import React from 'react';
import { FileDown, FileType, ListChecks } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ExportToolbarProps {
    onExportPdf: () => void;
    onExportWord: () => void;
    onExportMulti: () => void;
    disabled?: boolean;
}

const ExportToolbar: React.FC<ExportToolbarProps> = ({
    onExportPdf,
    onExportWord,
    onExportMulti,
    disabled
}) => {
    return (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 p-1.5 bg-background/80 backdrop-blur-md border border-border/60 rounded-full shadow-2xl z-50">
            <div className="flex items-center gap-1.5 px-2 mr-2 border-r border-border/50">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Export</span>
            </div>

            <button
                onClick={onExportPdf}
                disabled={disabled}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-xs font-semibold hover:opacity-90 active:scale-95 transition-all disabled:opacity-30 shadow-lg shadow-primary/20"
            >
                <FileDown className="w-4 h-4" />
                PDF
            </button>

            <button
                onClick={onExportWord}
                disabled={disabled}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-xs font-semibold hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-30 shadow-lg shadow-blue-600/20"
            >
                <FileType className="w-4 h-4" />
                Word
            </button>

            <div className="w-px h-6 bg-border/50 mx-1" />

            <button
                onClick={onExportMulti}
                disabled={disabled}
                className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-full text-xs font-semibold hover:bg-secondary/80 active:scale-95 transition-all disabled:opacity-30 border border-border/60 shadow-sm"
            >
                <ListChecks className="w-4 h-4" />
                Multi-Export
            </button>
        </div>
    );
};

export default ExportToolbar;
