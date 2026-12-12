import { useId, useState } from 'react';

function normalizeTerm(term) {
  return term.trim().replace(/\s+/g, ' ').toLowerCase();
}

function VocabularyWord({ word, meaning, dropCap }) {
  const id = useId();
  const [tip, setTip] = useState(null);

  function toggleTip(event) {
    if (tip) {
      setTip(null);
      return;
    }

    const button = event.currentTarget;
    button.focus({ preventScroll: true });
    const rect = button.getClientRects()[0];
    const width = document.documentElement.clientWidth;
    const halfTip = Math.min(152, (width - 24) / 2);
    const center = (rect.left + rect.right) / 2;
    const clampedCenter = Math.max(12 + halfTip, Math.min(center, width - 12 - halfTip));
    setTip({ offset: clampedCenter - rect.left, below: rect.top < 100 });
  }

  return (
    <span className="article-word">
      <button
        type="button"
        className="article-word-button"
        aria-expanded={Boolean(tip)}
        aria-describedby={tip ? id : undefined}
        onClick={toggleTip}
        onBlur={() => setTip(null)}
        onKeyDown={event => {
          if (event.key === 'Escape') setTip(null);
        }}
      >
        {dropCap ? <><span className="article-word-initial">{word[0]}</span>{word.slice(1)}</> : word}
      </button>
      {tip && (
        <span id={id} role="tooltip" className="article-word-tip"
          data-below={tip.below} style={{ left: tip.offset }}>
          {meaning}
        </span>
      )}
    </span>
  );
}

export default function ArticleReading({ text, vocabulary, hint }) {
  const terms = new Map();
  for (const { term, meaning, highlight } of vocabulary ?? []) {
    if (highlight !== false && term?.trim() && meaning?.trim()) {
      terms.set(normalizeTerm(term), meaning);
    }
  }

  const alternatives = [...terms.keys()]
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));
  const wordCharacter = '[\\p{L}\\p{M}\\p{N}_]';
  const pattern = alternatives.length
    ? new RegExp('(?<!' + wordCharacter + ')(' + alternatives.join('|') + ')(?!' + wordCharacter + ')', 'giu')
    : null;
  const paragraphs = (text ?? '').trim().split(/\r?\n(?:[^\S\r\n]*\r?\n)+/);

  return (
    <>
      {pattern && paragraphs.some(paragraph => paragraph.search(pattern) !== -1) && (
        <p className="article-reading-hint" lang="pt-BR">{hint}</p>
      )}
      <div className="article-text">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>
            {pattern ? paragraph.split(pattern).map((part, partIndex) => {
              const meaning = partIndex % 2 === 1 && terms.get(normalizeTerm(part));
              return meaning ? (
                <VocabularyWord
                  key={partIndex}
                  word={part}
                  meaning={meaning}
                  dropCap={index === 0 && partIndex === 1 && paragraph.startsWith(part)}
                />
              ) : part;
            }) : paragraph}
          </p>
        ))}
      </div>
    </>
  );
}
