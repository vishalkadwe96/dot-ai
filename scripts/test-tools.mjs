import assert from 'node:assert/strict';
import {documentQA,smartSummary,extractActions} from '../src/local-nlp.js';
const source="Project launch notes\nVishal will review the website by Friday.\nPlease prepare a demo video.\nThe dashboard tracks real local chat counts.\nNo action required on the logo.";
const q=documentQA(source,'Who will review the website?');assert(q.includes('Vishal will review the website by Friday'));assert(q.includes('[Line 2]'));assert(documentQA(source,'quantum physics').includes('No matching evidence'));
const s=smartSummary(source,3);assert(s.includes('3 of 5'));assert(s.includes('[Line'));
const a=extractActions(source);assert(a.includes('Vishal will review'));assert(a.includes('Please prepare'));assert(!a.includes('No action required'));assert(extractActions('There is a dashboard.').includes('No explicit action'));
console.log('PASS: source-based Q&A, missing evidence, extractive summarization and candidate task extraction.');
