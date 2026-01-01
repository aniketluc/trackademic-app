export const cvTemplate = (data: any) => {
  const { user, achievements, research } = data;

  // Helper for dates
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    });
  };

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Merriweather:ital,wght@0,300;0,400;0,700;1,300&display=swap');

      :root {
        --primary: #18181b; /* Zinc 900 */
        --secondary: #52525b; /* Zinc 600 */
        --accent: #059669; /* Emerald 600 */
        --bg: #ffffff;
        --border: #e4e4e7;
      }

      body {
        font-family: 'Inter', sans-serif;
        color: var(--primary);
        line-height: 1.5;
        margin: 0;
        padding: 40px 50px 80px 50px;
        background: var(--bg);
        font-size: 10pt;
      }

      @page {
        margin: 20px 0;
      }

      /* Header */
      header {
        border-bottom: 2px solid var(--primary);
        padding-bottom: 20px;
        margin-bottom: 30px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
      }

      .header-content h1 {
        font-family: 'Merriweather', serif;
        font-size: 24pt;
        margin: 0 0 8px 0;
        text-transform: uppercase;
        letter-spacing: -0.5px;
      }

      .header-content .headline {
        font-size: 11pt;
        color: var(--secondary);
        font-weight: 500;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .header-meta {
        font-size: 9pt;
        color: var(--secondary);
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }

      .header-meta span {
        display: flex;
        align-items: center;
        gap: 4px;
      }

      /* Links Column */
      .links-column {
        text-align: right;
        font-size: 9pt;
      }
      .links-column a {
        color: var(--primary);
        text-decoration: none;
        display: block;
        margin-bottom: 4px;
      }
      .links-column a:hover {
        text-decoration: underline;
      }

      /* Sections */
      .section {
        margin-bottom: 30px;
      }

      .section-title {
        font-size: 10pt;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: var(--accent);
        border-bottom: 1px solid var(--border);
        padding-bottom: 6px;
        margin-bottom: 16px;
      }

      /* Bio */
      .bio {
        font-family: 'Merriweather', serif;
        font-style: italic;
        color: var(--secondary);
        font-size: 10pt;
        line-height: 1.6;
        margin-bottom: 24px;
      }

      /* Items (Research/Achievements) */
      .item {
        margin-bottom: 16px;
      }

      .item-header {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        margin-bottom: 4px;
      }

      .item-title {
        font-weight: 700;
        font-size: 11pt;
        color: var(--primary);
      }

      .item-date {
        font-size: 9pt;
        color: var(--secondary);
        font-variant-numeric: tabular-nums;
      }

      .item-desc {
        color: var(--secondary);
        font-size: 9.5pt;
        margin: 0;
        white-space: pre-wrap;
      }
      
      .pill {
        display: inline-block;
        background: #f4f4f5;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 8pt;
        font-weight: 600;
        color: var(--secondary);
        margin-top: 4px;
      }

      /* Footer */
      footer {
        position: fixed;
        bottom: 0;
        left: 50px;
        right: 50px;
        text-align: center;
        font-size: 8pt;
        color: #a1a1aa;
        border-top: 1px solid var(--border);
        padding: 15px 0 20px 0;
        background: white;
      }
    </style>
  </head>
  <body>
    <header>
      <div class="header-content">
        <h1>${user.name}</h1>
        ${user.headline ? `<div class="headline">${user.headline}</div>` : ""}
        <div class="header-meta">
          ${user.email ? `<span>${user.email}</span>` : ""}
          ${user.location ? `<span>• ${user.location}</span>` : ""}
          ${user.department ? `<span>• ${user.department}</span>` : ""}
        </div>
      </div>
      <div class="links-column">
        ${
          user.links && user.links.length > 0
            ? user.links
                .map(
                  (link: any) =>
                    `<a href="${link.url}" target="_blank">${link.type}: ${new URL(link.url).hostname}</a>`
                )
                .join("")
            : ""
        }
      </div>
    </header>

    ${
      user.bio
        ? `
      <div class="section">
        <div class="section-title">Professional Summary</div>
        <div class="bio">${user.bio}</div>
      </div>
      `
        : ""
    }

    ${
      research && research.length > 0
        ? `
      <div class="section">
        <div class="section-title">Research & Publications</div>
        ${research
          .map(
            (r: any) => `
          <div class="item">
            <div class="item-header">
              <span class="item-title">${r.title}</span>
              <span class="item-date">${formatDate(r.createdAt)}</span>
            </div>
            ${r.description ? `<p class="item-desc">${r.description}</p>` : ""}
            <div class="pill">Research</div>
          </div>
        `
          )
          .join("")}
      </div>
      `
        : ""
    }

    ${
      achievements && achievements.length > 0
        ? `
      <div class="section">
        <div class="section-title">Key Achievements</div>
        ${achievements
          .map(
            (a: any) => `
          <div class="item">
            <div class="item-header">
              <span class="item-title">${a.title}</span>
              <span class="item-date">${formatDate(a.createdAt)}</span>
            </div>
            ${a.description ? `<p class="item-desc">${a.description}</p>` : ""}
             <div class="pill">Achievement</div>
          </div>
        `
          )
          .join("")}
      </div>
      `
        : ""
    }

    <footer>
      Generated by Trackademic on ${new Date().toLocaleDateString()}
    </footer>
  </body>
  </html>
  `;
};
