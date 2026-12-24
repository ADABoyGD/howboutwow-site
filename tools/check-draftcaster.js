#!/usr/bin/env node
import { checkDraftcasterIdentity } from '../lib/draftcaster/check-identity.js';

const errors = checkDraftcasterIdentity();
if (errors.length) {
  for (const error of errors) console.log(`ERROR draftcaster: ${error}`);
  console.log(`\n${errors.length} error(s)`);
  process.exit(1);
}
console.log('ok    draftcaster: stable player slugs, matching scouting cards, unique bios');
