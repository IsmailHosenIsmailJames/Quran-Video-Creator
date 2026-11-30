import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import { QuranWord, ScriptType } from '../../shared/types';

class QuranDatabaseService {
  private dbConnections = new Map<ScriptType, Database.Database>();

  private getDatabasePath(script: ScriptType): string {
    const isPackaged = app ? app.isPackaged : false;
    const basePath = isPackaged
      ? process.resourcesPath
      : process.cwd();
    return path.join(basePath, 'Quran Scripts', `${script}.db`);
  }

  private getConnection(script: ScriptType): Database.Database {
    if (!this.dbConnections.has(script)) {
      const dbPath = this.getDatabasePath(script);
      const db = new Database(dbPath, { readonly: true, fileMustExist: true });
      db.pragma('cache_size = 4000');
      this.dbConnections.set(script, db);
    }
    return this.dbConnections.get(script)!;
  }

  private toArabicDigits(num: number): string {
    const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(num).split('').map((d) => arabicDigits[Number(d)] || d).join('');
  }

  private cleanWord(word: QuranWord, totalWordsInAyah: number): QuranWord {
    let cleanedText = word.text || '';
    const isLastWord = word.word === totalWordsInAyah;

    // Preserve explicit Koranic stop signs before stripping proprietary QPC glyph forms
    cleanedText = cleanedText.replace(/\uFDF0/g, 'ۖ').replace(/\uFDF1/g, 'ۚ');

    // Detect Waqf marks before stripping proprietary ligatures:
    // 1) QPC Nastaleeq Presentation Forms-A ligature codes (0xFD00 - 0xFDFF)
    // 2) Standard Quranic Waqf Unicode (0x06D6 to 0x06DC, 0x06EC, 0x0615)
    const hasPresentationFormWaqf = /[\uFD00-\uFDFF]/.test(word.text || '');
    const hasStandardWaqf = /[\u06D6-\u06DC\u06EC\u0615]/.test(cleanedText);
    const hasWaqf = hasPresentationFormWaqf || hasStandardWaqf;

    // 1. Remove Arabic Presentation Forms-A ligature codes (0xFD00 - 0xFDFF)
    // which are used as proprietary glyphs in qpc-nastaleeq.db and cause fallback glyphs
    cleanedText = cleanedText.replace(/[\uFD00-\uFDFF]/g, '').trim();

    // 2. If it is the last word (Ayah number marker) and contains PUA characters (0xE000 - 0xF8FF),
    // pure digits, or small end marks, mark isAyahEnd and normalize to clean Arabic numeral
    if (isLastWord) {
      const hasPUA = /[\uE000-\uF8FF]/.test(cleanedText);
      const isAyahMarkerToken =
        !cleanedText ||
        hasPUA ||
        /^[٠-٩0-9\u06DF-\u06E1\s]+$/.test(cleanedText);
      if (isAyahMarkerToken) {
        return {
          ...word,
          text: this.toArabicDigits(word.ayah),
          hasWaqf: false,
          isAyahEnd: true,
        };
      }
    }

    // 3. Separate trailing Unicode Waqf / pause glyph(s) so UI renderers can pad them away
    // from the following RTL word (prevents IndoPak stop signs colliding with next Alif/Lam)
    let waqfMark: string | undefined;
    const waqfMatch = cleanedText.match(/[\s\u200C\u200D]*([\u0615\u06D6-\u06DC\u06EC]+)$/);
    if (waqfMatch && waqfMatch.index !== undefined && waqfMatch.index > 0) {
      const bodyOnly = cleanedText.slice(0, waqfMatch.index).trim();
      if (bodyOnly) {
        cleanedText = bodyOnly;
        waqfMark = waqfMatch[1];
      }
    }

    return {
      ...word,
      text: cleanedText || word.text,
      hasWaqf: hasWaqf || Boolean(waqfMark),
      waqfMark,
      isAyahEnd: false,
    };
  }

  public getAyahWords(script: ScriptType, surah: number, ayah: number): QuranWord[] {
    const db = this.getConnection(script);
    const stmt = db.prepare<[number, number], QuranWord>(
      'SELECT id, location, surah, ayah, word, text FROM words WHERE surah = ? AND ayah = ? ORDER BY word ASC'
    );
    const rows = stmt.all(surah, ayah);
    const totalWords = rows.length;
    return rows.map((w) => this.cleanWord(w, totalWords));
  }

  public getAyahRangeWords(
    script: ScriptType,
    surah: number,
    fromAyah: number,
    toAyah: number
  ): Record<number, QuranWord[]> {
    const db = this.getConnection(script);
    const stmt = db.prepare<[number, number, number], QuranWord>(
      'SELECT id, location, surah, ayah, word, text FROM words WHERE surah = ? AND ayah BETWEEN ? AND ? ORDER BY ayah ASC, word ASC'
    );
    const rows = stmt.all(surah, fromAyah, toAyah);

    // Group first to know total words per ayah
    const tempGrouped: Record<number, QuranWord[]> = {};
    for (const row of rows) {
      if (!tempGrouped[row.ayah]) {
        tempGrouped[row.ayah] = [];
      }
      tempGrouped[row.ayah].push(row);
    }

    const grouped: Record<number, QuranWord[]> = {};
    for (const [ayahKey, words] of Object.entries(tempGrouped)) {
      const aNum = Number(ayahKey);
      const totalWords = words.length;
      grouped[aNum] = words.map((w) => this.cleanWord(w, totalWords));
    }
    return grouped;
  }

  public closeAll(): void {
    for (const [script, conn] of this.dbConnections.entries()) {
      try {
        conn.close();
      } catch (err) {
        console.error(`Error closing database ${script}:`, err);
      }
    }
    this.dbConnections.clear();
  }
}

export const quranDbService = new QuranDatabaseService();
