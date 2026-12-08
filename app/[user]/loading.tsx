export default function Loading() {
  return (
    <div className="page">
      <nav className="nav">
        <a className="brand" href="/">
          git<span>rap</span>
        </a>
      </nav>
      <section className="sec sec-first">
        <p className="eyebrow">reading the log</p>
        <h2>
          pressing the record. <span className="it">ten seconds, give or take.</span>
        </h2>
        <p className="mute" style={{ marginTop: 16 }}>
          pulling the contribution calendar, every repo, and up to 500 pull request titles.
        </p>
        <div className="skeleton">
          <div className="sk t" />
          <div className="sk w" />
          <div className="sk" style={{ width: "72%" }} />
          <div className="sk" style={{ width: "54%" }} />
          <div className="sk" style={{ width: "63%" }} />
        </div>
      </section>
    </div>
  );
}
