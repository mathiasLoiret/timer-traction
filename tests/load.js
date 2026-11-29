// Charge des scripts de l'app (IIFE qui exposent un global sur window) dans un bac à sable Node.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(files, globals = {}) {
  const sandbox = { console, ...globals };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sandbox, { filename: f });
  }
  return sandbox;
}

// Les objets venus du bac à sable ont d'autres prototypes : les repasser en JSON avant deepStrictEqual
const plain = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

module.exports = { load, plain };
