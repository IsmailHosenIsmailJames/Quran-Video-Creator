const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

console.log('🚀 Verifying Local Studio Library Integration ("Pick & Go")...\n');

const projectRoot = path.join(__dirname, '..');
const libRoot = path.resolve(projectRoot, '..', 'recitation_proccesor', 'recitation');
const tempOutDir = path.join(projectRoot, '.cache', 'local-lib-test');
fs.mkdirSync(tempOutDir, { recursive: true });

execSync(
  `npx tsc src/shared/custom-timestamp-utils.ts src/shared/types.ts src/main/services/local-media-server.ts --outDir "${tempOutDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
  { cwd: projectRoot, stdio: 'inherit' }
);

const {
  validateAndParseTimestampJson,
  convertAyahToRelativeSegments,
  convertPreambleToRelativeSegments,
  reconcileSegmentsToSpokenWords,
} = require(path.join(tempOutDir, 'shared', 'custom-timestamp-utils.js'));

const { localMediaServer } = require(path.join(tempOutDir, 'main', 'services', 'local-media-server.js'));

let passed = 0;
let total = 0;

function assert(condition, testName) {
  total++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

async function main() {
  // 1. Verify recitations.json slug coverage & 20x114 files on disk
  console.log('--- 1. Reciter Catalog & 20x114 Bundle Matrix ---');
  const recitations = JSON.parse(fs.readFileSync(path.join(projectRoot, 'recitations.json'), 'utf8'));
  const slugged = recitations.filter((r) => Boolean(r.slug));
  assert(slugged.length === 20, `recitations.json has 20 local slugs (got ${slugged.length})`);

  let totalBundles = 0;
  for (const r of slugged) {
    let rCount = 0;
    for (let s = 1; s <= 114; s++) {
      const num = String(s).padStart(3, '0');
      const aac = path.join(libRoot, 'audio_compressed', 'aac_48k', r.slug, `${num}.m4a`);
      const ts = path.join(libRoot, 'timestamps', r.slug, 'surahs', `surah_${num}.json`);
      if (fs.existsSync(aac) && fs.existsSync(ts)) {
        rCount++;
        totalBundles++;
      }
    }
    assert(rCount === 114, `${r.slug} has all 114 .m4a + JSON pairs (got ${rCount})`);
  }
  assert(totalBundles === 2280, `Total verified local bundles = 2,280 (got ${totalBundles})`);

  // 2. Parse edge-case Surahs from local library
  console.log('\n--- 2. Edge-Case Surah Parsing & Preamble Checks ---');
  const edgeSurahs = [1, 2, 7, 9, 21, 36, 55, 78, 95, 96, 97, 102];
  for (const s of edgeSurahs) {
    const num = String(s).padStart(3, '0');
    const jsonPath = path.join(libRoot, 'timestamps', 'mishari_rashid_alafasy_murattal', 'surahs', `surah_${num}.json`);
    const raw = fs.readFileSync(jsonPath, 'utf8');
    const parsed = validateAndParseTimestampJson(raw);
    assert(parsed.success && parsed.data && parsed.data.surah_number === s, `Parsed Alafasy surah_${num}.json`);

    if (s === 2) {
      assert(Boolean(parsed.data.preamble?.has_basmala), 'Surah 2 detects embedded Basmala preamble');
    }
    if (s === 7) {
      assert(Boolean(parsed.data.preamble?.has_istiadha), 'Surah 7 detects embedded Istiadha preamble');
      const istSegs = convertPreambleToRelativeSegments(parsed.data.preamble.istiadha, 1.0, 0, 'taawwudh');
      assert(istSegs.length === 5 && istSegs[4].endMs > istSegs[0].startMs, 'Surah 7 Istiadha word segments valid');
    }
    if (s === 9) {
      assert(!parsed.data.preamble?.has_basmala, 'Surah 9 has no Basmala preamble');
    }
    if (s === 21) {
      const basSegs = convertPreambleToRelativeSegments(parsed.data.preamble.basmala, 1.0, 0, 'bismillah');
      assert(basSegs.length === 4 && parsed.data.ayahs[0].ayah_number === 1, 'Surah 21 Basmala (4 words) precedes Ayah 1 cleanly');
    }
    if (s === 55) {
      const a13 = parsed.data.ayahs.find((a) => a.ayah_number === 13);
      assert(Boolean(a13 && a13.start_ms < a13.end_ms), 'Surah 55 Ayah 13 valid monotonic window');
    }
  }

  // 3. Word-count mismatch & Sajdah reconciliation against SQLite DB (via sqlite3 CLI)
  console.log('\n--- 3. Word-Count Mismatch Reconciliation vs SQLite ---');
  const dbPath = path.join(projectRoot, 'Quran Scripts', 'qpc-nastaleeq.db');
  const mismatchSpots = [
    { s: 2, a: 181, label: '2:181 (compound split)' },
    { s: 7, a: 206, label: '7:206 (Sajdah)' },
    { s: 8, a: 6, label: '8:6 (compound split)' },
    { s: 13, a: 37, label: '13:37 (compound split)' },
    { s: 37, a: 130, label: '37:130 (Il-Yaasin)' },
    { s: 95, a: 1, label: '95:1 (phantom Basmala strip)' },
    { s: 96, a: 19, label: '96:19 (Sajdah standalone)' },
    { s: 97, a: 1, label: '97:1 (phantom Basmala strip)' },
  ];

  for (const spot of mismatchSpots) {
    const num = String(spot.s).padStart(3, '0');
    const jsonPath = path.join(libRoot, 'timestamps', 'mishari_rashid_alafasy_murattal', 'surahs', `surah_${num}.json`);
    const ts = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const ayahTiming = ts.ayahs.find((x) => x.ayah_number === spot.a);
    const sqlOut = execSync(
      `sqlite3 -json "${dbPath}" "SELECT word, text FROM words WHERE surah=${spot.s} AND ayah=${spot.a} ORDER BY word;"`,
      { encoding: 'utf8' }
    );
    const rows = JSON.parse(sqlOut);
    const spokenWords = rows.slice(0, -1).map((r) => ({ word: r.word, text: r.text, isAyahEnd: false }));
    spokenWords.push({ word: rows[rows.length - 1].word, text: rows[rows.length - 1].text, isAyahEnd: true });

    const relSegs = convertAyahToRelativeSegments(ayahTiming, 1.0, ayahTiming.start_ms, spokenWords);
    const maxWordIdx = Math.max(...relSegs.map((x) => x.wordIndex));
    const minWordIdx = Math.min(...relSegs.map((x) => x.wordIndex));
    const spokenCount = spokenWords.length - 1;
    assert(
      relSegs.length > 0 && minWordIdx >= 1 && maxWordIdx <= spokenCount,
      `${spot.label}: segments bounded [1..${spokenCount}] (got [${minWordIdx}..${maxWordIdx}], segs=${relSegs.length})`
    );
  }

  // Also test reconcileSegmentsToSpokenWords directly on 6,236 Alafasy ayahs against qpc-nastaleeq.db
  const allRowsJson = execSync(
    `sqlite3 -json "${dbPath}" "SELECT surah, ayah, word, text FROM words ORDER BY surah, ayah, word;"`,
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  const allRows = JSON.parse(allRowsJson);
  const grouped = new Map();
  for (const r of allRows) {
    const key = `${r.surah}:${r.ayah}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(r);
  }

  let totalAyahsChecked = 0;
  let totalOutOfRange = 0;
  for (let s = 1; s <= 114; s++) {
    const num = String(s).padStart(3, '0');
    const jsonPath = path.join(libRoot, 'timestamps', 'mishari_rashid_alafasy_murattal', 'surahs', `surah_${num}.json`);
    const ts = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    for (const a of ts.ayahs) {
      totalAyahsChecked++;
      const rows = grouped.get(`${s}:${a.ayah_number}`) || [];
      const spoken = rows.slice(0, -1).map((r, idx) => ({ word: r.word, text: r.text, isAyahEnd: false }));
      const segs = convertAyahToRelativeSegments(a, 1.0, a.start_ms, spoken);
      const maxIdx = Math.max(...segs.map((x) => x.wordIndex));
      const minIdx = Math.min(...segs.map((x) => x.wordIndex));
      if (minIdx < 1 || maxIdx > spoken.length) {
        totalOutOfRange++;
        console.error(`Out of range at ${s}:${a.ayah_number}: [${minIdx}..${maxIdx}] vs spoken=${spoken.length}`);
      }
    }
  }
  assert(totalAyahsChecked === 6236 && totalOutOfRange === 0, `Reconciled all 6,236 ayahs cleanly (outOfRange=${totalOutOfRange})`);

  // 4. Verify LocalMediaServer streams .m4a with audio/mp4 MIME & 206 Partial Content
  console.log('\n--- 4. LocalMediaServer .m4a HTTP Range Streaming ---');
  const port = await localMediaServer.start();
  const sampleM4a = path.join(libRoot, 'audio_compressed', 'aac_48k', 'mishari_rashid_alafasy_murattal', '001.m4a');
  const res = await new Promise((resolve, reject) => {
    const req = http.get(
      `http://127.0.0.1:${port}/media?path=${encodeURIComponent(sampleM4a)}`,
      { headers: { Range: 'bytes=0-1023' } },
      (response) => {
        const chunks = [];
        response.on('data', (c) => chunks.push(c));
        response.on('end', () => {
          resolve({
            statusCode: response.statusCode,
            contentType: response.headers['content-type'],
            contentRange: response.headers['content-range'],
            bytes: Buffer.concat(chunks).length,
          });
        });
      }
    );
    req.on('error', reject);
  });
  localMediaServer.stop();

  assert(res.statusCode === 206, `.m4a range request returns 206 Partial Content (got ${res.statusCode})`);
  assert(res.contentType === 'audio/mp4', `.m4a Content-Type is audio/mp4 (got ${res.contentType})`);
  assert(res.bytes === 1024, `.m4a streamed exact requested byte range (got ${res.bytes})`);

  console.log(`\n==========================================`);
  console.log(`Results: ${passed} / ${total} checks passed.`);
  console.log(`==========================================`);
  if (passed !== total) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
