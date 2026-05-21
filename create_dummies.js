import fs from 'fs';

const files = [
  'AddOtherIncome',
  'Attendance',
  'AuditLogs',
  'BusinessManagement',
  'DiscountManagement',
  'Reminders',
  'ReturnInwards',
  'ReturnOutwards',
  'Targets',
  'Debts',
  'Categories',
  'UserManagement',
  'Settings'
];

files.forEach(f => {
  const path = `src/screens/${f}.tsx`;
  if (!fs.existsSync(path)) {
    fs.writeFileSync(path, `import React from 'react';\nexport function ${f}() { return <div>${f}</div>; }\n`);
    console.log('Created ' + path);
  }
});
