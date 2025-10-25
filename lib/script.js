import fs from 'fs';

// === CONFIG ===
const INPUT_FILE = './input.md';
const OUTPUT_BASENAME = './output'; // Will generate output_1.md, output_2.md...
const QUESTIONS_PER_FILE = 65;

// === HEADER TO PREPEND ===
const HEADER = `---
layout: exam
---

# Practice Exam 50
`;

// === HELPER FUNCTIONS ===
function getCorrectAnswerIndexes(options) {
  const indexes = [];
  options.forEach((opt, i) => {
    if (opt.includes('[x]')) indexes.push(i);
  });
  return indexes;
}

function transformQuestionBlock(
  index,
  questionText,
  images,
  options,
  answerIndexes
) {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  let output = `${index}. ${questionText}\n`;

  if (images.length > 0) {
    images.forEach(img => {
      output += `${img.replace('(images/', '(/images/')}\n`;
    });
  }

  options.forEach((opt, i) => {
    const clean = opt.replace(/- \[[ x]\]\s*/, '').trim();
    output += `    - ${letters[i]}. ${clean}\n`;
  });

  const correctLetters = answerIndexes.map(i => letters[i]).join('');

  output += `
    <details markdown=1><summary markdown="span">Answer</summary>

    Correct Answer: ${correctLetters}

    </details>\n
`;

  return output;
}

function convertMarkdown(content) {
  const blocks = content.split(/\n### /).filter(b => b.trim());
  const convertedQuestions = [];

  let index = 0;
  for (const block of blocks) {
    const lines = block.split('\n').filter(l => l.trim());
    if (!lines.length) continue;

    const questionLine = lines[0].trim();
    const imageLines = lines.filter(l => l.startsWith('!['));
    const optionLines = lines.filter(l => /^- \[[ x]\]/.test(l));
    if (!optionLines.length) continue;

    const answerIndexes = getCorrectAnswerIndexes(optionLines);
    if (!answerIndexes.length) continue;

    const formatted = transformQuestionBlock(
      index,
      questionLine,
      imageLines,
      optionLines,
      answerIndexes
    );
    convertedQuestions.push(formatted);
    index++;
  }

  return convertedQuestions;
}

// === FILE SPLITTER ===
function writeSplitFiles(questions) {
  let part = 1;
  for (let i = 0; i < questions.length; i += QUESTIONS_PER_FILE) {
    const chunk = questions.slice(i, i + QUESTIONS_PER_FILE);

    // Renumber questions in this chunk starting from 0
    const renumbered = chunk.map((q, idx) => {
      // Replace the original number (before the first dot) with idx
      return q.replace(/^\d+\./, `${idx}.`);
    });

    const filePath = `${OUTPUT_BASENAME}_${part}.md`;
    const content = `${HEADER}\n${renumbered.join('\n')}`;
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`📝 Wrote ${filePath} with ${chunk.length} questions`);
    part++;
  }
}

// === EXECUTION ===
try {
  const input = fs.readFileSync(INPUT_FILE, 'utf8');
  const convertedQuestions = convertMarkdown(input);
  writeSplitFiles(convertedQuestions);
  console.log(`✅ Done. ${convertedQuestions.length} questions processed.`);
} catch (err) {
  console.error('❌ Error:', err.message);
}
