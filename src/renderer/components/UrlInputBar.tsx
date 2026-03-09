import React, { useState, useEffect } from 'react';
import { RotateCcw, Globe, Hash } from 'lucide-react';
import { ServiceItem } from '@/types/swagger';

interface UrlInputBarProps {
    selectedService: ServiceItem | null;
    onRefresh: () => void;
    onServiceChange: (baseUrl: string, servicePath: string) => void;
}

const PROXY_PREFIX = 'http://localhost:3002/proxy/swagger?url=';
const FIXED_BASE_URL = 'http://dev.console.trombone.okestro.cloud';

const UrlInputBar: React.FC<UrlInputBarProps> = ({ selectedService, onRefresh, onServiceChange }) => {
    const [servicePath, setServicePath] = useState('');

    useEffect(() => {
        if (selectedService) {
            setServicePath(selectedService.name);
        } else {
            setServicePath('');
        }
    }, [selectedService]);

    const stripProxy = (url: string) => {
        if (!url) return '';
        if (url.startsWith(PROXY_PREFIX)) {
            try {
                return decodeURIComponent(url.replace(PROXY_PREFIX, ''));
            } catch {
                return url.replace(PROXY_PREFIX, '');
            }
        }
        return url;
    };

    const fullUrlPreview = servicePath
        ? `${FIXED_BASE_URL}/${servicePath.replace(/^\//, '').replace(/\/api$/, '')}/api/swagger-ui/index.html`
        : '';

    return (
        <div className="flex flex-col gap-2 w-full max-w-4xl mx-auto">
            <div className="flex items-center gap-3 w-full">
                {/* Fixed Base URL Display */}
                <div className="flex-[1.5] flex items-center gap-2 px-4 py-2 bg-muted/30 border border-border/20 rounded-l-full text-[10px] text-muted-foreground truncate">
                    <Globe className="w-3.5 h-3.5" />
                    <span className="font-medium truncate">{FIXED_BASE_URL}</span>
                </div>

                {/* Service Path Input */}
                <div className="flex-1 relative group">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors">
                        <Hash className="w-3.5 h-3.5" />
                    </div>
                    <input
                        type="text"
                        value={servicePath}
                        onChange={(e) => setServicePath(stripProxy(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && onServiceChange(FIXED_BASE_URL, servicePath)}
                        placeholder="Service Name (e.g. auth)"
                        className="w-full pl-9 pr-4 py-2 bg-muted/50 border-l border-border/20 text-xs focus:bg-background outline-none transition-all"
                    />
                </div>

                <div className="flex items-center gap-2 pr-1">
                    <button
                        onClick={() => onServiceChange(FIXED_BASE_URL, servicePath)}
                        className="px-5 py-2 bg-primary text-primary-foreground rounded-r-full text-[10px] font-bold hover:opacity-90 active:scale-95 shadow-lg shadow-primary/20 transition-all whitespace-nowrap"
                    >
                        {selectedService ? 'Update' : 'Register'}
                    </button>

                    <button
                        onClick={onRefresh}
                        disabled={!selectedService}
                        className="p-2.5 rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 active:scale-95 disabled:opacity-30 disabled:pointer-events-none shadow-sm transition-all"
                        title="Reload Swagger Spec"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* URL Preview */}
            {fullUrlPreview && (
                <div className="px-4 text-[9px] text-muted-foreground font-mono truncate opacity-60">
                    Preview: <span className="text-primary/70">{fullUrlPreview}</span>
                </div>
            )}
        </div>
    );
};

export default UrlInputBar;
