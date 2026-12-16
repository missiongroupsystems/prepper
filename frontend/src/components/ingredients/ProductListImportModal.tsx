'use client';

/**
 * Import a product list (.xlsx). The columns are Mission Sourcing's product file headers, so a
 * Sourcing export imports as it is and any other procurement tool's list imports once its
 * columns are renamed. After the import the modal stays open to show what was skipped and why.
 */
import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Upload } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { importIngredientsProductList, ApiError } from '@/lib/api';
import type { ProductListImportResult } from '@/types';

interface ProductListImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const INVALIDATED_KEYS = ['ingredients', 'categories', 'outlets', 'suppliers', 'supplier-ingredients'];

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function summary(res: ProductListImportResult): string[] {
  return [
    `${plural(res.ingredients_created, 'ingredient')} added`,
    ...(res.ingredients_updated > 0 ? [`${plural(res.ingredients_updated, 'ingredient')} updated`] : []),
    `${plural(res.supplier_prices_created + res.supplier_prices_updated, 'supplier price')} saved`,
    ...(res.suppliers_created > 0 ? [`${plural(res.suppliers_created, 'supplier')} added`] : []),
    ...(res.outlets_created > 0 ? [`${plural(res.outlets_created, 'outlet')} added`] : []),
    ...(res.categories_created > 0 ? [`${plural(res.categories_created, 'tag')} added`] : []),
  ];
}

export function ProductListImportModal({ isOpen, onClose }: ProductListImportModalProps) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ProductListImportResult | null>(null);

  function handleClose() {
    setFile(null);
    setIsImporting(false);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
    onClose();
  }

  async function handleImport() {
    if (!file) return;
    setIsImporting(true);
    try {
      const res = await importIngredientsProductList(file);
      INVALIDATED_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      toast.success('Import complete', { description: summary(res).join(' · ') });
      if (res.skipped.length === 0 && res.warnings.length === 0) {
        handleClose();
        return;
      }
      setResult(res);
    } catch (e) {
      toast.error('Import failed', {
        description: e instanceof ApiError ? e.message : 'Import failed. Please try again.',
      });
    } finally {
      setIsImporting(false);
    }
  }

  const footer = result ? (
    <Button type="button" onClick={handleClose}>
      Done
    </Button>
  ) : (
    <>
      <Button type="button" variant="outline" onClick={handleClose} disabled={isImporting}>
        Cancel
      </Button>
      <Button type="button" disabled={!file || isImporting} onClick={handleImport}>
        {isImporting ? 'Importing…' : 'Import'}
      </Button>
    </>
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import product list" disableClose={isImporting} footer={footer}>
      {result ? (
        <div className="space-y-4 text-sm">
          <p>{summary(result).join(' · ')}</p>
          {result.skipped.length > 0 && (
            <div>
              <p className="mb-1.5 font-medium">{plural(result.skipped.length, 'row')} not imported</p>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-muted-foreground">
                {result.skipped.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          {result.warnings.length > 0 && (
            <div>
              <p className="mb-1.5 font-medium">To check</p>
              <ul className="max-h-48 space-y-1 overflow-y-auto text-muted-foreground">
                {result.warnings.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            One row per product, per supplier. Use the template&apos;s columns, or upload a product export from
            Mission Sourcing as it is. Importing adds and updates; it never deletes.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-card border border-input px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary"
          >
            <Upload className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{file ? file.name : 'Select a product list (.xlsx)'}</span>
          </button>
        </div>
      )}
    </Modal>
  );
}
