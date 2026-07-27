import { DatabaseAdapter } from "../db/adapter.ts";
import { TestBattery } from "../../types";
import { mscib40Battery } from "../../services/mscib40";
import { msvib30Battery } from "../../services/msvib30";
import { mssib30Battery } from "../../services/mssib30";
import { msefb30Battery } from "../../services/msefb30";

export const BatteriesRepository = {
  initTable() {
    try {
      DatabaseAdapter.exec(`
        CREATE TABLE IF NOT EXISTS test_batteries (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          abbreviation TEXT,
          description TEXT,
          category TEXT,
          intended_population TEXT,
          est_time TEXT,
          instructions TEXT,
          norm_mean REAL,
          norm_sd REAL,
          iq_mean REAL,
          iq_sd REAL,
          active INTEGER DEFAULT 1,
          is_archived INTEGER DEFAULT 0,
          data_json TEXT,
          created_at TEXT,
          updated_at TEXT
        );
      `);

      // Seed MSCIB-40, MSVIB-30, MSSIB-30, and MSEFB-30 if not already present
      const existingMscib = DatabaseAdapter.get("SELECT id FROM test_batteries WHERE id = ?", mscib40Battery.id);
      if (!existingMscib) {
        this.saveBattery(mscib40Battery);
      }
      const existingMsvib = DatabaseAdapter.get("SELECT id FROM test_batteries WHERE id = ?", msvib30Battery.id);
      if (!existingMsvib) {
        this.saveBattery(msvib30Battery);
      }
      const existingMssib = DatabaseAdapter.get("SELECT id FROM test_batteries WHERE id = ?", mssib30Battery.id);
      if (!existingMssib) {
        this.saveBattery(mssib30Battery);
      }
      const existingMsefb = DatabaseAdapter.get("SELECT id FROM test_batteries WHERE id = ?", msefb30Battery.id);
      if (!existingMsefb) {
        this.saveBattery(msefb30Battery);
      }
    } catch (err) {
      console.error("Failed to init test_batteries table:", err);
    }
  },

  getAllBatteries(): TestBattery[] {
    this.initTable();
    try {
      const rows = DatabaseAdapter.all("SELECT * FROM test_batteries WHERE is_archived = 0 ORDER BY updated_at DESC") || [];
      if (rows.length === 0) {
        return [mscib40Battery];
      }
      return rows.map((row: any) => {
        if (row.data_json) {
          try {
            const parsed = JSON.parse(row.data_json);
            return {
              ...parsed,
              id: row.id,
              title: row.title || parsed.title,
              abbreviation: row.abbreviation || parsed.abbreviation,
              description: row.description || parsed.description,
              category: row.category || parsed.category,
              active: row.active === 1,
              isArchived: row.is_archived === 1,
              normMean: row.norm_mean ?? parsed.normMean,
              normSd: row.norm_sd ?? parsed.normSd,
              iqMean: row.iq_mean ?? parsed.iqMean,
              iqSd: row.iq_sd ?? parsed.iqSd
            };
          } catch (e) {
            console.error("Failed to parse battery data_json:", e);
          }
        }
        return mscib40Battery;
      });
    } catch (e) {
      console.error("Error loading batteries:", e);
      return [mscib40Battery];
    }
  },

  getBatteryById(id: string): TestBattery | null {
    this.initTable();
    try {
      const row = DatabaseAdapter.get("SELECT * FROM test_batteries WHERE id = ?", id);
      if (!row) return id === mscib40Battery.id ? mscib40Battery : null;
      if (row.data_json) {
        return JSON.parse(row.data_json);
      }
      return null;
    } catch (e) {
      console.error("Error loading battery by id:", e);
      return id === mscib40Battery.id ? mscib40Battery : null;
    }
  },

  saveBattery(battery: TestBattery): TestBattery {
    this.initTable();
    const now = new Date().toISOString();
    const dataJson = JSON.stringify(battery);
    
    DatabaseAdapter.run(`
      INSERT INTO test_batteries (
        id, title, abbreviation, description, category, intended_population, est_time, instructions,
        norm_mean, norm_sd, iq_mean, iq_sd, active, is_archived, data_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        abbreviation = excluded.abbreviation,
        description = excluded.description,
        category = excluded.category,
        intended_population = excluded.intended_population,
        est_time = excluded.est_time,
        instructions = excluded.instructions,
        norm_mean = excluded.norm_mean,
        norm_sd = excluded.norm_sd,
        iq_mean = excluded.iq_mean,
        iq_sd = excluded.iq_sd,
        active = excluded.active,
        is_archived = excluded.is_archived,
        data_json = excluded.data_json,
        updated_at = excluded.updated_at
    `,
      battery.id,
      battery.title,
      battery.abbreviation || '',
      battery.description || '',
      battery.category || 'Cognitive & Emotional Intelligence Batteries',
      battery.intendedPopulation || 'General Adult',
      battery.estTime || '15 mins',
      battery.instructions || '',
      battery.normMean ?? 18.50,
      battery.normSd ?? 5.20,
      battery.iqMean ?? 100,
      battery.iqSd ?? 15,
      battery.active ? 1 : 0,
      battery.isArchived ? 1 : 0,
      dataJson,
      now,
      now
    );

    return battery;
  },

  deleteBattery(id: string): boolean {
    this.initTable();
    try {
      DatabaseAdapter.run("UPDATE test_batteries SET is_archived = 1, active = 0 WHERE id = ?", id);
      return true;
    } catch (e) {
      console.error("Error archiving battery:", e);
      return false;
    }
  }
};
