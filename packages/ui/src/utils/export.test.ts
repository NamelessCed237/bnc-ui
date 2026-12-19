import { describe, expect, it } from 'vitest';
import { csvSeparator, toCsv, toXlsx } from './export';

const readBytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
const readText = async (blob: Blob) =>
  new TextDecoder('utf-8', { ignoreBOM: true }).decode(await readBytes(blob));

describe('export', () => {
  it('écrit un CSV échappé, avec BOM pour Excel', async () => {
    const csv = await readText(
      toCsv(
        [
          ['Name', 'Note'],
          ['Lampe', 'dit "bonjour"; ok'],
          [3.5, null],
        ],
        ';',
      ),
    );
    expect(csv).toBe('﻿Name;Note\r\nLampe;"dit ""bonjour""; ok"\r\n3.5;');
  });

  it('choisit le séparateur selon la langue', () => {
    expect(csvSeparator('fr')).toBe(';');
    expect(csvSeparator('en')).toBe(',');
  });

  it('produit un classeur XLSX (archive zip) contenant les cellules', async () => {
    const blob = toXlsx([
      ['Name', 'Price'],
      ['Lampe <design>', 49.9],
    ]);
    const bytes = await readBytes(blob);
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('xl/worksheets/sheet1.xml');
    expect(text).toContain('Lampe &lt;design&gt;');
    expect(text).toContain('<v>49.9</v>');
  });
});
