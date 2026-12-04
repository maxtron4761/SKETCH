const fs = require('fs').promises;
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

/**
 * Ensures the data directory exists
 */
const ensureDataDir = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      console.error('Error creating data directory:', err.message);
    }
  }
};

/**
 * Ensures a specific JSON file exists with default empty array []
 */
const ensureFileExists = async (fileName) => {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, fileName);
  try {
    await fs.access(filePath);
  } catch (err) {
    // File does not exist, initialize with empty array
    await fs.writeFile(filePath, JSON.stringify([], null, 2), 'utf-8');
  }
  return filePath;
};

/**
 * Reads all records from a JSON file
 * @param {string} fileName - e.g. 'submissions.json'
 * @returns {Promise<Array>}
 */
const readRecords = async (fileName) => {
  try {
    const filePath = await ensureFileExists(fileName);
    const rawData = await fs.readFile(filePath, 'utf-8');
    if (!rawData.trim()) {
      return [];
    }
    return JSON.parse(rawData);
  } catch (error) {
    console.error(`Error reading ${fileName}:`, error.message);
    throw new Error(`Failed to read data from ${fileName}: ${error.message}`);
  }
};

/**
 * Writes records to a JSON file
 * @param {string} fileName
 * @param {Array} records
 */
const writeRecords = async (fileName, records) => {
  try {
    const filePath = await ensureFileExists(fileName);
    await fs.writeFile(filePath, JSON.stringify(records, null, 2), 'utf-8');
    return records;
  } catch (error) {
    console.error(`Error writing to ${fileName}:`, error.message);
    throw new Error(`Failed to write data to ${fileName}: ${error.message}`);
  }
};

/**
 * Appends a new record to a JSON file without deleting previous records
 * @param {string} fileName
 * @param {Object} data
 * @returns {Promise<Object>} The saved record with id and timestamp
 */
const appendRecord = async (fileName, data) => {
  const records = await readRecords(fileName);

  const newRecord = {
    id: data.id || `rec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    ...data,
    createdAt: data.createdAt || new Date().toISOString(),
  };

  records.push(newRecord);
  await writeRecords(fileName, records);

  // If appending to a specific file (not submissions.json), also append to submissions.json master log
  if (fileName !== 'submissions.json') {
    try {
      const allSubmissions = await readRecords('submissions.json');
      allSubmissions.push({
        submissionId: newRecord.id,
        category: fileName.replace('.json', ''),
        record: newRecord,
        submittedAt: new Date().toISOString(),
      });
      await writeRecords('submissions.json', allSubmissions);
    } catch (subErr) {
      console.warn('Could not update master submissions.json:', subErr.message);
    }
  }

  return newRecord;
};

/**
 * Finds a record by ID or orderNumber in a JSON file
 * @param {string} fileName
 * @param {string} id
 */
const findRecordById = async (fileName, id) => {
  const records = await readRecords(fileName);
  return (
    records.find(
      (item) =>
        String(item.id) === String(id) ||
        String(item._id) === String(id) ||
        String(item.orderNumber) === String(id)
    ) || null
  );
};

/**
 * Updates a record by ID or orderNumber in a JSON file
 * Automatically propagates updates to master submissions.json if applicable
 * @param {string} fileName
 * @param {string} id
 * @param {Object} updateData
 */
const updateRecordById = async (fileName, id, updateData) => {
  const records = await readRecords(fileName);
  const index = records.findIndex(
    (item) =>
      String(item.id) === String(id) ||
      String(item._id) === String(id) ||
      String(item.orderNumber) === String(id)
  );

  if (index === -1) {
    return null;
  }

  records[index] = {
    ...records[index],
    ...updateData,
    updatedAt: new Date().toISOString(),
  };

  await writeRecords(fileName, records);

  // Synchronize master submissions.json if updating a specific collection
  if (fileName !== 'submissions.json') {
    try {
      const allSubmissions = await readRecords('submissions.json');
      let modified = false;
      const target = records[index];

      for (let i = 0; i < allSubmissions.length; i++) {
        const sub = allSubmissions[i];
        const isMatch =
          String(sub.submissionId) === String(id) ||
          (sub.record && (
            String(sub.record.id) === String(id) ||
            String(sub.record._id) === String(id) ||
            String(sub.record.orderNumber) === String(id) ||
            (target.orderNumber && String(sub.record.orderNumber) === String(target.orderNumber)) ||
            (target.id && String(sub.record.id) === String(target.id))
          ));

        if (isMatch) {
          allSubmissions[i] = {
            ...sub,
            record: {
              ...(sub.record || {}),
              ...target,
            },
            updatedAt: new Date().toISOString(),
          };
          modified = true;
        }
      }

      if (modified) {
        await writeRecords('submissions.json', allSubmissions);
      }
    } catch (subErr) {
      console.warn('Could not synchronize master submissions.json on update:', subErr.message);
    }
  }

  return records[index];
};

/**
 * Deletes a record by ID or orderNumber in a JSON file
 * Automatically removes matching records from master submissions.json
 * @param {string} fileName
 * @param {string} id
 */
const deleteRecordById = async (fileName, id) => {
  const records = await readRecords(fileName);
  const index = records.findIndex(
    (item) =>
      String(item.id) === String(id) ||
      String(item._id) === String(id) ||
      String(item.orderNumber) === String(id)
  );

  if (index === -1) {
    return false;
  }

  const deletedRecord = records.splice(index, 1)[0];
  await writeRecords(fileName, records);

  // Synchronize master submissions.json by removing corresponding entries
  if (fileName !== 'submissions.json') {
    try {
      const allSubmissions = await readRecords('submissions.json');
      const filtered = allSubmissions.filter((sub) => {
        const matchesSubmissionId =
          String(sub.submissionId) === String(id) ||
          String(sub.submissionId) === String(deletedRecord.id) ||
          String(sub.submissionId) === String(deletedRecord.orderNumber);

        const matchesRecord =
          sub.record && (
            String(sub.record.id) === String(id) ||
            String(sub.record._id) === String(id) ||
            String(sub.record.orderNumber) === String(id) ||
            (deletedRecord.orderNumber && String(sub.record.orderNumber) === String(deletedRecord.orderNumber)) ||
            (deletedRecord.id && String(sub.record.id) === String(deletedRecord.id))
          );

        return !(matchesSubmissionId || matchesRecord);
      });

      if (filtered.length !== allSubmissions.length) {
        await writeRecords('submissions.json', filtered);
      }
    } catch (subErr) {
      console.warn('Could not clean master submissions.json on delete:', subErr.message);
    }
  }

  return deletedRecord;
};

module.exports = {
  readRecords,
  writeRecords,
  appendRecord,
  findRecordById,
  updateRecordById,
  deleteRecordById,
  ensureFileExists,
};
