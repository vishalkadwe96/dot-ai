import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/export-chat.js','utf8'),ctx);
const chat={title:'Project / Alpha',messages:[{role:'user',text:'Explain AI'},{role:'assistant',text:'Reply',attachmentName:'doc.pdf'},{role:'assistant',text:'Image',imagePrompt:'cat',imageId:'private-id'},{role:'assistant',text:'Pending',pending:true}]};
const text=ctx.exportConversationText(chat);
assert.match(text,/You:\nExplain AI/);assert.match(text,/\[Attachment: doc.pdf\]/);assert.match(text,/\[Generated image prompt: cat\]/);assert(!text.includes('private-id'));assert(!text.includes('Pending'));assert.match(ctx.exportConversationText(chat,'markdown'),/^# Project/);
assert.equal(ctx.exportFilename(chat.title,'txt'),'dot-ai-Project-Alpha.txt');
console.log('PASS: transcript, Markdown, safe filename, no internal image IDs or pending rows.');
