import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function Pager({ page, hasMore, onPage }) {
  if (!page && !hasMore) return null;
  return <div className="pager" aria-label="Pagination">
    <button className="button secondary" disabled={!page} onClick={() => onPage(page - 1)}><ArrowLeft size={16} /> Previous</button>
    <span>Page {page + 1}</span>
    <button className="button secondary" disabled={!hasMore} onClick={() => onPage(page + 1)}>Next <ArrowRight size={16} /></button>
  </div>;
}

