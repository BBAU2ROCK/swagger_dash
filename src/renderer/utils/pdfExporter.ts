import { OpenAPISpec, ParsedTagGroup } from '@/types/swagger';
import { parseSpecToTagGroups, schemaToString } from './swaggerParser';

/**
 * Generate a standalone HTML string for PDF export.
 * This HTML includes styles optimized for A4 printing.
 */
export function generateApiHtml(spec: OpenAPISpec): string {
  const tagGroups = parseSpecToTagGroups(spec);

  const styles = `
    body { font-family: 'Noto Sans KR', sans-serif; padding: 20px; line-height: 1.6; color: #1a202c; }
    .page-break { page-break-after: always; }
    h1 { color: #2d3748; border-bottom: 2px solid #ed64a6; padding-bottom: 10px; font-size: 28px; }
    h2 { color: #4a5568; margin-top: 30px; border-left: 5px solid #667eea; padding-left: 10px; font-size: 22px; }
    .endpoint { border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 20px; overflow: hidden; }
    .endpoint-header { background: #f7fafc; padding: 10px 15px; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 10px; }
    .method { padding: 4px 10px; border-radius: 4px; color: white; font-weight: bold; font-size: 12px; text-transform: uppercase; width: 60px; text-align: center; }
    .method-get { background: #3182ce; }
    .method-post { background: #38a169; }
    .method-put { background: #dd6b20; }
    .method-delete { background: #e53e3e; }
    .path { font-family: monospace; font-weight: bold; font-size: 14px; }
    .details { padding: 15px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #edf2f7; padding: 8px; text-align: left; }
    th { background: #f8fafc; font-weight: bold; }
    pre { background: #f1f5f9; padding: 10px; border-radius: 4px; font-family: monospace; font-size: 11px; white-space: pre-wrap; }
    .cover { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 900px; text-align: center; }
    .cover h1 { border: none; font-size: 48px; margin-bottom: 20px; }
  `;

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>${styles}</style>
    </head>
    <body>
      <div class="cover">
        <h1>${spec?.info?.title || 'API Specification'}</h1>
        <h3>Documentation</h3>
        <p>Version: ${spec?.info?.version || '1.0.0'}</p>
        <p>Generated Date: ${new Date().toLocaleString()}</p>
      </div>
      <div class="page-break"></div>
  `;

  tagGroups.forEach(group => {
    html += `<h2>${group.tag}</h2>`;
    group.endpoints.forEach(ep => {
      const { method, path, operation } = ep;
      html += `
        <div class="endpoint">
          <div class="endpoint-header">
            <span class="method method-${method}">${method}</span>
            <span class="path">${path}</span>
          </div>
          <div class="details">
            <p><strong>Summary:</strong> ${operation.summary || '-'}</p>
            ${operation.description ? `<p><strong>Description:</strong> ${operation.description}</p>` : ''}
            
            ${operation.parameters && operation.parameters.length > 0 ? `
              <h4>Parameters</h4>
              <table>
                <thead><tr><th>Name</th><th>In</th><th>Required</th><th>Description</th></tr></thead>
                <tbody>
                  ${operation.parameters.map(p => `
                    <tr>
                      <td>${p.name}</td>
                      <td>${p.in}</td>
                      <td>${p.required ? 'Yes' : 'No'}</td>
                      <td>${p.description || '-'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}

            ${operation.requestBody ? `
              <h4>Request Body</h4>
              ${Object.entries(operation.requestBody.content).map(([m, c]) => `
                <p>Content-Type: ${m}</p>
                <pre>${c.schema ? schemaToString(c.schema, spec) : 'any'}</pre>
              `).join('')}
            ` : ''}

            <h4>Responses</h4>
            ${Object.entries(operation.responses).map(([code, res]) => `
              <div style="margin-bottom: 10px;">
                <strong>${code}:</strong> ${res.description}
                ${res.content ? Object.entries(res.content).map(([m, c]) => `
                  <pre>${c.schema ? schemaToString(c.schema, spec) : 'any'}</pre>
                `).join('') : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });
  });

  html += `</body></html>`;
  return html;
}
