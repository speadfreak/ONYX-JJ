import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Tatari (ታታሪ) — Ethiopia's unified skilled-workforce marketplace | JJ ONYX case study";

/**
 * On-brand OG card for the Tatari case study: ONYX obsidian canvas,
 * gold headline, mint accent edge and the three headline stats.
 * Latin-only copy — the OG rasterizer ships without an Ethiopic face.
 */
export default function Image() {
  const gold = "#D4A857";
  const mint = "#3EE6B0";
  const ink = "rgba(255,255,255,0.92)";
  const dim = "rgba(255,255,255,0.55)";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background:
            "linear-gradient(135deg, #0A0A0F 0%, #12101A 55%, #1A1408 100%)",
          color: ink,
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* mint edge */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: 6,
            background: mint,
            display: "flex",
          }}
        />

        {/* kicker row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 26,
              letterSpacing: 10,
              color: dim,
              textTransform: "uppercase",
            }}
          >
            JJ ONYX
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              letterSpacing: 6,
              color: gold,
              textTransform: "uppercase",
            }}
          >
            Case Study — 2026
          </div>
        </div>

        {/* headline block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 132,
              fontWeight: 700,
              letterSpacing: 6,
              color: gold,
              lineHeight: 1,
            }}
          >
            TATARI
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 38,
              lineHeight: 1.35,
              color: ink,
              maxWidth: 950,
            }}
          >
            Ethiopia&apos;s unified skilled-workforce marketplace — five apps, one
            verified-skill taxonomy, bilingual from day one.
          </div>
        </div>

        {/* stat chips */}
        <div style={{ display: "flex", gap: 20 }}>
          {[
            { value: "5", label: "PURPOSE-BUILT APPS" },
            { value: "583/583", label: "EN + AMHARIC PARITY" },
            { value: "FREE", label: "FOREVER, FOR WORKERS" },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                border: `1px solid rgba(212,168,87,0.45)`,
                borderRadius: 16,
                padding: "20px 30px",
                background: "rgba(212,168,87,0.08)",
              }}
            >
              <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: gold }}>
                {s.value}
              </div>
              <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, color: dim }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
