// Turns WHOOP records (recovery, sleep, workouts) into flat CSV rows.
// Kept separate from the download script so it can be tested without WHOOP.

const stamp = (iso) => (iso ? new Date(iso).toLocaleString("sv-SE") : ""); // local time
const round1 = (n) => (n == null ? "" : Math.round(n * 10) / 10);
const minutes = (ms) => (ms == null ? "" : Math.round(ms / 60000));
const dig = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);

// Each column: [header, how to get the value from one record]
export const KINDS = {
  // A WHOOP "cycle" is one physiological day: from waking up to the next sleep.
  cycles: {
    path: "/v2/cycle",
    columns: [
      ["id", (r) => r.id],
      ["start", (r) => stamp(r.start)],
      ["end", (r) => stamp(r.end)],
      ["score_state", (r) => r.score_state],
      ["strain", (r) => round1(dig(r, "score.strain"))],
      ["avg_hr", (r) => dig(r, "score.average_heart_rate")],
      ["max_hr", (r) => dig(r, "score.max_heart_rate")],
      ["steps", (r) => r.step_count ?? dig(r, "score.step_count")],
    ],
  },
  recovery: {
    path: "/v2/recovery",
    columns: [
      ["created", (r) => stamp(r.created_at)],
      ["sleep_id", (r) => r.sleep_id],
      ["score_state", (r) => r.score_state],
      ["calibrating", (r) => (dig(r, "score.user_calibrating") ? 1 : dig(r, "score") ? 0 : "")],
      ["recovery_pct", (r) => dig(r, "score.recovery_score")],
      ["resting_hr", (r) => dig(r, "score.resting_heart_rate")],
      ["hrv_ms", (r) => round1(dig(r, "score.hrv_rmssd_milli"))],
      ["spo2_pct", (r) => round1(dig(r, "score.spo2_percentage"))],
      ["skin_temp_c", (r) => round1(dig(r, "score.skin_temp_celsius"))],
    ],
  },
  sleep: {
    path: "/v2/activity/sleep",
    columns: [
      ["id", (r) => r.id],
      ["start", (r) => stamp(r.start)],
      ["end", (r) => stamp(r.end)],
      ["nap", (r) => (r.nap ? 1 : 0)],
      ["score_state", (r) => r.score_state],
      ["in_bed_min", (r) => minutes(dig(r, "score.stage_summary.total_in_bed_time_milli"))],
      ["awake_min", (r) => minutes(dig(r, "score.stage_summary.total_awake_time_milli"))],
      ["light_min", (r) => minutes(dig(r, "score.stage_summary.total_light_sleep_time_milli"))],
      ["deep_min", (r) => minutes(dig(r, "score.stage_summary.total_slow_wave_sleep_time_milli"))],
      ["rem_min", (r) => minutes(dig(r, "score.stage_summary.total_rem_sleep_time_milli"))],
      ["no_data_min", (r) => minutes(dig(r, "score.stage_summary.total_no_data_time_milli"))],
      ["sleep_cycles", (r) => dig(r, "score.stage_summary.sleep_cycle_count")],
      ["disturbances", (r) => dig(r, "score.stage_summary.disturbance_count")],
      ["need_baseline_min", (r) => minutes(dig(r, "score.sleep_needed.baseline_milli"))],
      ["need_from_debt_min", (r) => minutes(dig(r, "score.sleep_needed.need_from_sleep_debt_milli"))],
      ["need_from_strain_min", (r) => minutes(dig(r, "score.sleep_needed.need_from_recent_strain_milli"))],
      ["need_from_nap_min", (r) => minutes(dig(r, "score.sleep_needed.need_from_recent_nap_milli"))],
      ["respiratory_rate", (r) => round1(dig(r, "score.respiratory_rate"))],
      ["performance_pct", (r) => round1(dig(r, "score.sleep_performance_percentage"))],
      ["consistency_pct", (r) => round1(dig(r, "score.sleep_consistency_percentage"))],
      ["efficiency_pct", (r) => round1(dig(r, "score.sleep_efficiency_percentage"))],
    ],
  },
  workouts: {
    path: "/v2/activity/workout",
    columns: [
      ["id", (r) => r.id],
      ["start", (r) => stamp(r.start)],
      ["end", (r) => stamp(r.end)],
      ["sport", (r) => r.sport_name ?? r.sport_id],
      ["score_state", (r) => r.score_state],
      ["strain", (r) => round1(dig(r, "score.strain"))],
      ["avg_hr", (r) => dig(r, "score.average_heart_rate")],
      ["max_hr", (r) => dig(r, "score.max_heart_rate")],
      ["recorded_pct", (r) => round1(dig(r, "score.percent_recorded"))],
      ["distance_m", (r) => round1(dig(r, "score.distance_meter"))],
      ["altitude_gain_m", (r) => round1(dig(r, "score.altitude_gain_meter"))],
      ...[0, 1, 2, 3, 4, 5].map((z) => {
        const name = ["zero", "one", "two", "three", "four", "five"][z];
        return [`zone${z}_min`, (r) => minutes(dig(r, `score.zone_durations.zone_${name}_milli`))];
      }),
    ],
  },
};

const cell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Oldest first, so the file reads like a diary.
export function toCsv(kind, records) {
  const { columns } = KINDS[kind];
  const sorted = [...records].sort((a, b) =>
    String(a.start ?? a.created_at).localeCompare(String(b.start ?? b.created_at))
  );
  const lines = [columns.map(([h]) => h).join(",")];
  for (const r of sorted) lines.push(columns.map(([, get]) => cell(get(r))).join(","));
  return lines.join("\n") + "\n";
}
