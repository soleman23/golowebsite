/**
 * /features block 8: the Locker — season and all-time net, win rate, best
 * round and the player's place in the crew. Decorative. It shows only what the
 * app's Locker has (see season-stats in lib/content/capabilities.ts): no
 * handicap trend, no record per format and no head-to-head record.
 *
 * The reference leaves a screenshot slot here; this is the CSS stand-in the
 * build spec calls for, so the page ships without waiting on app captures.
 */

import { lockerStats } from "@/lib/mockData";
import styles from "./mockups.module.css";

export function LockerCard() {
  return (
    <div
      className={styles.glassCard}
      role="img"
      aria-label="The Locker: $231 net for the season, $1,204 all time, a 61% win rate, a best round of $64, and second of nine in the crew."
    >
      <div className={styles.glassCardInner} aria-hidden="true">
        <div className={styles.rowBetween}>
          <span className={styles.cardKicker}>YOUR LOCKER · MIKE</span>
          <span className={styles.cardMeta}>28 rounds this season</span>
        </div>

        <div className={styles.lockerTotals}>
          <div className={styles.lockerTotal}>
            <span className={styles.lockerTotalLabel}>SEASON NET</span>
            <span className={styles.lockerTotalValue}>+$231</span>
          </div>
          <div className={styles.lockerTotal}>
            <span className={styles.lockerTotalLabel}>ALL TIME</span>
            <span
              className={`${styles.lockerTotalValue} ${styles.lockerTotalMuted}`}
            >
              +$1,204
            </span>
          </div>
        </div>

        <div className={styles.lockerTable}>
          {lockerStats.map((row) => (
            <div key={row.label} className={styles.lockerRow}>
              <span className={styles.lockerStat}>{row.label}</span>
              <span className={styles.lockerDetail}>{row.detail}</span>
              <span className={styles.lockerValue}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
