import { useState, useEffect } from "react";
import "./triple-phone-demo.css";

const liveCards = [
  {
    id: 1,
    badge: "Coming Up",
    badgeIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    value: "1h 23m",
    valueClass: "gold",
    sub: "until tee time",
    tip: "Pinehurst No. 2 \u2022 4:10 PM",
    status: { type: "confirmed", text: "Confirmed" },
  },
  {
    id: 2,
    badge: "Weather",
    badgeIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    ),
    icon: "\u2601\uFE0F",
    value: "72\u00B0F",
    sub: "Partly Cloudy",
    detail: "Wind 8mph NE",
  },
  {
    id: 3,
    badge: "On Course",
    badgeIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    value: "Hole 7",
    valueClass: "sm",
    sub: "Par 4 \u2022 438 yards",
    quote: '"Favor the left. Right bunker is a round-killer."',
    tip: "Handicap 3",
  },
  {
    id: 4,
    badge: "Crew Update",
    badgeIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
      </svg>
    ),
    icon: "\u2708\uFE0F",
    value: "Jake Landed",
    valueClass: "sm",
    sub: "RDU Airport \u2022 Just now",
    status: { type: "info", text: "En Route" },
  },
];

const leaderboardPlayers = [
  { pos: "1", initials: "MC", name: "Marcus Chen", score: "-2", scoreClass: "under", skins: 4, money: "$80", isLeader: true },
  { pos: "2", initials: "JM", name: "Jake Morrison", score: "-1", scoreClass: "under", skins: 2, money: "$40" },
  { pos: "3", initials: "DW", name: "Devon Williams", score: "E", scoreClass: "even", skins: 1, money: "$20" },
  { pos: "-", initials: "RO", name: "Ryan O'Connor", score: "+3", scoreClass: "over", skins: 0 },
  { pos: "-", initials: "TN", name: "Tommy Nguyen", score: "+5", scoreClass: "over", skins: 0 },
  { pos: "-", initials: "AH", name: "Alex Hartman", score: "+2", scoreClass: "over", skins: 0 },
];

const balances = [
  { initials: "MC", name: "Marcus Chen", detail: "Paid for dinner, golf cart", amount: "+$142", amountClass: "owed", status: "is owed" },
  { initials: "JM", name: "Jake Morrison", detail: "Paid for lodging deposit", amount: "+$89", amountClass: "owed", status: "is owed" },
  { initials: "DW", name: "Devon Williams", detail: "All settled up", amount: "$0", amountClass: "settled", status: "settled" },
  { initials: "RO", name: "Ryan O'Connor", detail: "Owes for dinner, drinks", amount: "-$67", amountClass: "owes", status: "owes" },
  { initials: "TN", name: "Tommy Nguyen", detail: "Owes for range balls", amount: "-$34", amountClass: "owes", status: "owes" },
];

const activities = [
  { icon: "\uD83C\uDF7D\uFE0F", iconClass: "food", title: "Dinner at The Deuce", meta: "Marcus paid \u2022 Yesterday", amount: "$847", split: "\u00F7 8 people" },
  { icon: "\u26F3", iconClass: "golf", title: "Golf Cart Rental", meta: "Marcus paid \u2022 Yesterday", amount: "$320", split: "\u00F7 4 carts" },
  { icon: "\uD83C\uDFE8", iconClass: "lodging", title: "Lodging Deposit", meta: "Jake paid \u2022 Dec 15", amount: "$2,400", split: "\u00F7 8 people" },
  { icon: "\uD83C\uDF7A", iconClass: "food", title: "Bar Tab \u2014 Day 1", meta: "Devon paid \u2022 Yesterday", amount: "$286", split: "\u00F7 8 people" },
  { icon: "\uD83D\uDE90", iconClass: "transport", title: "Airport Shuttle", meta: "Jake paid \u2022 Dec 27", amount: "$180", split: "\u00F7 6 people" },
];

export function TriplePhoneDemo() {
  const [currentLiveCard, setCurrentLiveCard] = useState(0);
  const [exitingLiveCard, setExitingLiveCard] = useState<number | null>(null);
  const [currentLedgerTab, setCurrentLedgerTab] = useState(0);
  const [exitingLedgerTab, setExitingLedgerTab] = useState<number | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const liveInterval = setInterval(() => {
      setExitingLiveCard(currentLiveCard);
      setTimeout(() => {
        setCurrentLiveCard((prev) => (prev + 1) % liveCards.length);
        setExitingLiveCard(null);
      }, 300);
    }, 4500);
    return () => clearInterval(liveInterval);
  }, [currentLiveCard]);

  useEffect(() => {
    const ledgerInterval = setInterval(() => {
      setExitingLedgerTab(currentLedgerTab);
      setTimeout(() => {
        setCurrentLedgerTab((prev) => (prev + 1) % 3);
        setExitingLedgerTab(null);
      }, 300);
    }, 4000);
    return () => clearInterval(ledgerInterval);
  }, [currentLedgerTab]);

  useEffect(() => {
    const bannerTimeout = setTimeout(() => setShowBanner(true), 3000);
    const hideBannerTimeout = setTimeout(() => setShowBanner(false), 6000);
    const showAgainInterval = setInterval(() => {
      setShowBanner(true);
      setTimeout(() => setShowBanner(false), 3000);
    }, 8000);
    return () => {
      clearTimeout(bannerTimeout);
      clearTimeout(hideBannerTimeout);
      clearInterval(showAgainInterval);
    };
  }, []);

  return (
    <div className="triple-phone-demo" data-testid="triple-phone-demo">
      <div className="tpd-phones-container">
        {/* PHONE 1: LIVE FEED */}
        <div className="tpd-phone-wrapper" data-testid="phone-live-feed">
          <span className="tpd-phone-label">Live Feed</span>
          <div className="tpd-phone-frame">
            <div className="tpd-phone-btn-left silent" />
            <div className="tpd-phone-btn-left vol1" />
            <div className="tpd-phone-btn-left vol2" />
            <div className="tpd-phone-screen">
              <div className="tpd-dynamic-island" />
              <div className="tpd-screen-content">
                <div className="tpd-live-header">
                  <div className="tpd-live-header-left">
                    <div className="tpd-live-dot-wrap">
                      <span className="tpd-live-dot" />
                      <span className="tpd-live-ring" />
                    </div>
                    <span className="tpd-live-text">Live</span>
                  </div>
                  <span className="tpd-header-time">2:47 PM</span>
                </div>
                <div className="tpd-trip-bar">
                  <span className="tpd-trip-name">Pinehurst Invitational</span>
                  <span className="tpd-trip-status">Day 2 of 4</span>
                </div>
                <div className="tpd-cards-container">
                  {liveCards.map((card, index) => (
                    <div
                      key={card.id}
                      className={`tpd-live-card ${index === currentLiveCard ? "active" : ""} ${index === exitingLiveCard ? "exiting" : ""}`}
                    >
                      <div className="tpd-card-badge">
                        {card.badgeIcon}
                        {card.badge}
                      </div>
                      {card.icon && <div className="tpd-card-icon">{card.icon}</div>}
                      <div className={`tpd-card-value ${card.valueClass || ""}`}>{card.value}</div>
                      <div className="tpd-card-sub">{card.sub}</div>
                      {card.quote && <div className="tpd-card-quote">{card.quote}</div>}
                      {card.tip && <div className="tpd-card-tip">{card.tip}</div>}
                      {card.detail && <div className="tpd-card-detail">{card.detail}</div>}
                      {card.status && (
                        <div className={`tpd-card-status ${card.status.type}`}>
                          {card.status.type === "confirmed" && (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                          {card.status.type === "info" && (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <circle cx="12" cy="12" r="10" />
                              <line x1="12" y1="16" x2="12" y2="12" />
                              <line x1="12" y1="8" x2="12.01" y2="8" />
                            </svg>
                          )}
                          {card.status.text}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="tpd-dots">
                  {liveCards.map((_, index) => (
                    <span key={index} className={`tpd-dot ${index === currentLiveCard ? "active" : ""}`} />
                  ))}
                </div>
                <div className="tpd-home-indicator" />
              </div>
            </div>
          </div>
        </div>

        {/* PHONE 2: LEADERBOARD */}
        <div className="tpd-phone-wrapper" data-testid="phone-leaderboard">
          <span className="tpd-phone-label">Leaderboard</span>
          <div className="tpd-phone-frame">
            <div className="tpd-phone-btn-left silent" />
            <div className="tpd-phone-btn-left vol1" />
            <div className="tpd-phone-btn-left vol2" />
            <div className="tpd-phone-screen dark">
              <div className="tpd-dynamic-island" />
              <div className="tpd-screen-content">
                <div className="tpd-lb-header">
                  <div className="tpd-lb-header-left">
                    <span className="tpd-lb-title">Day 1 Skins</span>
                    <span className="tpd-lb-badge">$20/hole</span>
                  </div>
                  <div className="tpd-lb-live">
                    <span className="tpd-live-dot" />
                    Live
                  </div>
                </div>
                <div className="tpd-lb-progress">
                  <div className="tpd-lb-progress-top">
                    <span>Hole 12 of 18</span>
                    <span>7 skins won</span>
                  </div>
                  <div className="tpd-lb-progress-bar">
                    <div className="tpd-lb-progress-fill" />
                  </div>
                </div>
                <div className="tpd-lb-table">
                  <div className="tpd-lb-table-head">
                    <span>#</span>
                    <span>Player</span>
                    <span style={{ textAlign: "center" }}>Today</span>
                    <span style={{ textAlign: "right" }}>Skins</span>
                  </div>
                  <div className="tpd-lb-table-body">
                    {leaderboardPlayers.map((player, index) => (
                      <div key={index} className={`tpd-lb-row ${player.isLeader ? "leader" : ""}`}>
                        <span className="tpd-lb-pos">{player.pos}</span>
                        <div className="tpd-lb-player">
                          <div className="tpd-lb-avatar">{player.initials}</div>
                          <span className="tpd-lb-name">{player.name}</span>
                        </div>
                        <span className={`tpd-lb-score ${player.scoreClass}`}>{player.score}</span>
                        <div className="tpd-lb-skins">
                          <div className="tpd-lb-skins-count">{player.skins}</div>
                          {player.money && <div className="tpd-lb-skins-money">{player.money}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="tpd-lb-footer">
                  <div className="tpd-lb-stat">
                    <div className="tpd-lb-stat-val gold">$40</div>
                    <div className="tpd-lb-stat-label">Carryover</div>
                  </div>
                  <div className="tpd-lb-stat">
                    <div className="tpd-lb-stat-val">7</div>
                    <div className="tpd-lb-stat-label">Skins Won</div>
                  </div>
                  <div className="tpd-lb-stat">
                    <div className="tpd-lb-stat-val">$100</div>
                    <div className="tpd-lb-stat-label">Pot Left</div>
                  </div>
                </div>
                <div className={`tpd-lb-banner ${showBanner ? "visible" : ""}`}>
                  <span className="tpd-lb-banner-icon">\uD83D\uDD25</span>
                  <div className="tpd-lb-banner-content">
                    <div className="tpd-lb-banner-title">Skin Won \u2014 Hole 12</div>
                    <div className="tpd-lb-banner-msg">Marcus wins $40</div>
                  </div>
                </div>
                <div className="tpd-home-indicator" style={{ background: "rgba(255, 255, 255, 0.12)" }} />
              </div>
            </div>
          </div>
        </div>

        {/* PHONE 3: LEDGER */}
        <div className="tpd-phone-wrapper" data-testid="phone-ledger">
          <span className="tpd-phone-label">Ledger</span>
          <div className="tpd-phone-frame">
            <div className="tpd-phone-btn-left silent" />
            <div className="tpd-phone-btn-left vol1" />
            <div className="tpd-phone-btn-left vol2" />
            <div className="tpd-phone-screen">
              <div className="tpd-dynamic-island" />
              <div className="tpd-screen-content">
                <div className="tpd-ledger-header">
                  <div className="tpd-ledger-header-left">
                    <div className="tpd-ledger-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                        <line x1="2" y1="7" x2="22" y2="7" />
                      </svg>
                    </div>
                    <span className="tpd-ledger-title">Trip Ledger</span>
                  </div>
                  <span className="tpd-ledger-badge">3 unsettled</span>
                </div>
                <div className="tpd-ledger-summary">
                  <div className="tpd-ledger-total-label">Total Trip Expenses</div>
                  <div className="tpd-ledger-total">$3,247</div>
                  <div className="tpd-ledger-total-sub">Across 8 people \u2022 23 transactions</div>
                </div>
                <div className="tpd-ledger-tabs">
                  {["Balances", "Activity", "Settle"].map((tab, index) => (
                    <div
                      key={tab}
                      className={`tpd-ledger-tab ${index === currentLedgerTab ? "active" : ""}`}
                    >
                      {tab}
                    </div>
                  ))}
                </div>
                <div className="tpd-ledger-pages">
                  {/* Balances Page */}
                  <div className={`tpd-ledger-page ${currentLedgerTab === 0 ? "active" : ""} ${exitingLedgerTab === 0 ? "exiting" : ""}`}>
                    <div className="tpd-ledger-list">
                      {balances.map((balance, index) => (
                        <div key={index} className="tpd-ledger-row">
                          <div className="tpd-ledger-row-avatar">{balance.initials}</div>
                          <div className="tpd-ledger-row-info">
                            <div className="tpd-ledger-row-name">{balance.name}</div>
                            <div className="tpd-ledger-row-detail">{balance.detail}</div>
                          </div>
                          <div>
                            <div className={`tpd-ledger-row-amount ${balance.amountClass}`}>{balance.amount}</div>
                            <div className="tpd-ledger-row-status">{balance.status}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Activity Page */}
                  <div className={`tpd-ledger-page ${currentLedgerTab === 1 ? "active" : ""} ${exitingLedgerTab === 1 ? "exiting" : ""}`}>
                    <div className="tpd-ledger-list">
                      {activities.map((activity, index) => (
                        <div key={index} className="tpd-activity-row">
                          <div className={`tpd-activity-icon ${activity.iconClass}`}>{activity.icon}</div>
                          <div className="tpd-activity-info">
                            <div className="tpd-activity-title">{activity.title}</div>
                            <div className="tpd-activity-meta">{activity.meta}</div>
                          </div>
                          <div>
                            <div className="tpd-activity-amount">{activity.amount}</div>
                            <div className="tpd-activity-split">{activity.split}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Settle Page */}
                  <div className={`tpd-ledger-page ${currentLedgerTab === 2 ? "active" : ""} ${exitingLedgerTab === 2 ? "exiting" : ""}`}>
                    <div className="tpd-settle-card">
                      <div className="tpd-settle-header">
                        <div className="tpd-settle-avatars">
                          <div className="tpd-ledger-row-avatar">RO</div>
                          <div className="tpd-ledger-row-avatar">\u2192</div>
                          <div className="tpd-ledger-row-avatar">MC</div>
                        </div>
                        <div className="tpd-settle-info">
                          <div className="tpd-settle-title">Ryan \u2192 Marcus</div>
                          <div className="tpd-settle-desc">For dinner, drinks</div>
                        </div>
                        <div className="tpd-settle-amount">$67</div>
                      </div>
                      <div className="tpd-settle-methods">
                        <div className="tpd-settle-method primary">Venmo</div>
                        <div className="tpd-settle-method">Cash</div>
                      </div>
                    </div>
                    <div className="tpd-settle-card">
                      <div className="tpd-settle-header">
                        <div className="tpd-settle-avatars">
                          <div className="tpd-ledger-row-avatar">TN</div>
                          <div className="tpd-ledger-row-avatar">\u2192</div>
                          <div className="tpd-ledger-row-avatar">JM</div>
                        </div>
                        <div className="tpd-settle-info">
                          <div className="tpd-settle-title">Tommy \u2192 Jake</div>
                          <div className="tpd-settle-desc">For range balls</div>
                        </div>
                        <div className="tpd-settle-amount">$34</div>
                      </div>
                      <div className="tpd-settle-methods">
                        <div className="tpd-settle-method primary">Venmo</div>
                        <div className="tpd-settle-method">Cash</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="tpd-home-indicator" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TriplePhoneDemo;
