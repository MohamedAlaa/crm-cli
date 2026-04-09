const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const DATA_DIR = path.join(os.homedir(), '.crm');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

class Store {
  constructor(entityName) {
    this.entityName = entityName;
    this.filePath = path.join(DATA_DIR, `${entityName}.json`);
    ensureDataDir();
    this._ensureFile();
  }

  _ensureFile() {
    if (!fs.existsSync(this.filePath)) {
      this._writeRaw({ version: 1, records: [] });
    }
  }

  _readRaw() {
    const content = fs.readFileSync(this.filePath, 'utf-8');
    return JSON.parse(content);
  }

  _writeRaw(data) {
    const tmpPath = this.filePath + '.tmp';
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.filePath);
  }

  readAll() {
    return this._readRaw().records;
  }

  findById(id) {
    return this.readAll().find((r) => r.id === id) || null;
  }

  insert(record) {
    const data = this._readRaw();
    data.records.push(record);
    this._writeRaw(data);
    return record;
  }

  update(id, fields) {
    const data = this._readRaw();
    const index = data.records.findIndex((r) => r.id === id);
    if (index === -1) return null;
    data.records[index] = { ...data.records[index], ...fields };
    this._writeRaw(data);
    return data.records[index];
  }

  remove(id) {
    const data = this._readRaw();
    const index = data.records.findIndex((r) => r.id === id);
    if (index === -1) return false;
    data.records.splice(index, 1);
    this._writeRaw(data);
    return true;
  }

  filter(predicateFn) {
    return this.readAll().filter(predicateFn);
  }
}

module.exports = { Store, DATA_DIR };
