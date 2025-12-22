export const cvTemplate = (data: any) => {
  const { user, achievements, research } = data;

  return `
  <!DOCTYPE html>
  <html>
  <head>
    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 40px;
      }
      h1 { margin-bottom: 4px; }
      h2 { border-bottom: 1px solid #ccc; }
      .section { margin-top: 24px; }
      .item { margin-bottom: 12px; }
    </style>
  </head>
  <body>
    <h1>${user.name}</h1>
    <p>${user.email}</p>

    <div class="section">
      <h2>Achievements</h2>
      ${achievements
        .map(
          (a: any) => `
            <div class="item">
              <strong>${a.title}</strong>
              <p>${a.description ?? ""}</p>
            </div>
          `
        )
        .join("")}
    </div>

    <div class="section">
      <h2>Research</h2>
      ${research
        .map(
          (r: any) => `
            <div class="item">
              <strong>${r.title}</strong>
              <p>${r.description ?? ""}</p>
            </div>
          `
        )
        .join("")}
    </div>
  </body>
  </html>
  `;
};
