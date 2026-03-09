import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, AlignmentType, PageBreak } from 'docx';
import { OpenAPISpec } from '@/types/swagger';
import { parseSpecToTagGroups, schemaToString } from './swaggerParser';

/**
 * Generate a Word document (docx) buffer from OpenAPI specifications.
 */
export async function generateWordDoc(spec: OpenAPISpec): Promise<Uint8Array> {
    const tagGroups = parseSpecToTagGroups(spec);

    const sections = [];

    // Cover Page
    sections.push({
        properties: {},
        children: [
            new Paragraph({
                text: spec?.info?.title || 'API Specification',
                heading: HeadingLevel.TITLE,
                alignment: AlignmentType.CENTER,
                spacing: { before: 2000 },
            }),
            new Paragraph({
                text: 'API Specification',
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
            }),
            new Paragraph({
                children: [
                    new TextRun({ text: `Version: ${spec?.info?.version || '1.0.0'}`, bold: true }),
                ],
                alignment: AlignmentType.CENTER,
                spacing: { before: 1000 },
            }),
            new Paragraph({
                text: `Generated Date: ${new Date().toLocaleString()}`,
                alignment: AlignmentType.CENTER,
                spacing: { before: 500 },
            }),
            new Paragraph({ children: [new PageBreak()] }),
        ],
    });

    // Content
    const contentChildren: any[] = [];

    tagGroups.forEach(group => {
        contentChildren.push(new Paragraph({
            text: group.tag,
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 },
        }));

        group.endpoints.forEach(ep => {
            const { method, path, operation } = ep;

            contentChildren.push(new Paragraph({
                children: [
                    new TextRun({ text: `[${method.toUpperCase()}] `, bold: true, color: '2d3748' }),
                    new TextRun({ text: path, bold: true }),
                ],
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
            }));

            contentChildren.push(new Paragraph({
                children: [
                    new TextRun({ text: 'Summary: ', bold: true }),
                    new TextRun({ text: operation.summary || '-' }),
                ],
            }));

            if (operation.description) {
                contentChildren.push(new Paragraph({
                    children: [
                        new TextRun({ text: 'Description: ', bold: true }),
                        new TextRun({ text: operation.description }),
                    ],
                }));
            }

            // Parameters Table
            if (operation.parameters && operation.parameters.length > 0) {
                contentChildren.push(new Paragraph({
                    children: [new TextRun({ text: 'Parameters', bold: true })],
                    spacing: { before: 100 }
                }));
                contentChildren.push(new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    rows: [
                        new TableRow({
                            children: [
                                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Name', bold: true })] })] }),
                                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'In', bold: true })] })] }),
                                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Required', bold: true })] })] }),
                                new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Description', bold: true })] })] }),
                            ],
                        }),
                        ...operation.parameters.map(p => new TableRow({
                            children: [
                                new TableCell({ children: [new Paragraph(p.name)] }),
                                new TableCell({ children: [new Paragraph(p.in)] }),
                                new TableCell({ children: [new Paragraph(p.required ? 'Yes' : 'No')] }),
                                new TableCell({ children: [new Paragraph(p.description || '-')] }),
                            ],
                        })),
                    ],
                }));
            }

            if (operation.requestBody) {
                contentChildren.push(new Paragraph({
                    children: [new TextRun({ text: 'Request Body', bold: true })],
                    spacing: { before: 100 }
                }));
                Object.entries(operation.requestBody.content).forEach(([mt, ct]) => {
                    contentChildren.push(new Paragraph({ text: `Content-Type: ${mt}` }));
                    if (ct.schema) {
                        contentChildren.push(new Paragraph({ text: schemaToString(ct.schema, spec) }));
                    }
                });
            }

            contentChildren.push(new Paragraph({ text: '' })); // Spacing
        });
    });

    const doc = new Document({
        sections: [
            sections[0],
            {
                properties: {},
                children: contentChildren,
            }
        ],
    });

    // Use Packer.toBlob() in renderer process (browser context).
    // Packer.toBuffer() uses jszip's 'nodebuffer' type which is Node.js-only
    // and throws "nodebuffer is not supported by this platform" in the renderer.
    const blob = await Packer.toBlob(doc);
    const arrayBuffer = await blob.arrayBuffer();
    return new Uint8Array(arrayBuffer);
}
