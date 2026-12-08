export default function Loading() {
  return (
    <div className="loadpage">
      <div className="loadcard">
        <a className="brand" href="/">
          git<span>rap</span>
        </a>
        <p className="kicker" style={{ marginTop: 26 }}>
          reading the log
        </p>
        <h2>
          pressing the record. <span className="it">ten seconds, give or take.</span>
        </h2>
        <p className="mute" style={{ marginTop: 14 }}>
          pulling the contribution calendar, every repo you own, and up to 500 pull request titles.
        </p>
        <div className="skeleton">
          <div className="sk t" />
          <div className="sk w" />
          <div className="sk" style={{ width: "72%" }} />
          <div className="sk" style={{ width: "54%" }} />
        </div>
      </div>
    </div>
  );
}
