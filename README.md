# mandarin-at-home
Mandarin flashcards for everyday life at home, in town and on the road.

An offline web app for the iPhone home screen: about 1,500 words in 23 topics, with characters, pinyin, the phone's own Mandarin voice an example sentence for every word, and 69 short stories to read to a baby. Practise reading, speaking or listening. Words marked "Again" collect in one mistakes list across all topics. Progress stays on your phone; nothing personal is in this repository.

**Install:** open the app in Safari, tap Share, then "Add to Home Screen".

- `docs/` is the finished app, served by GitHub Pages
- `src/words.txt` holds the words, `src/word_sentences.txt` and `src/sentences.txt` the example sentences, `src/stories.txt` the stories, `src/starter.txt` the first 122 words with their own sentences
- `src/app.js`, `src/icons.js`, `src/style.css` are the app
- `tools/build_words.py` adds the pinyin and makes `src/words.json`; `tools/overrides.txt` settles words with more than one reading
- `npm install`, then `npm run build` makes `docs/` again
- `npm test` needs Playwright

Pinyin: based on [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Font: Alegreya Sans (SIL Open Font License).
