import React, { useState, useEffect } from 'react';
import { ServiceItem, OpenAPISpec, ParsedTagGroup } from '@/types/swagger';
import { loadServices, addService, removeService, updateService } from '@/utils/serviceStore';
import { fetchSwaggerSpec, parseSpecToTagGroups } from '@/utils/swaggerParser';
import Layout from '@/components/Layout';
import ServiceListPanel from '@/components/ServiceListPanel';
import UrlInputBar from '@/components/UrlInputBar';
import ApiDocViewer from '@/components/ApiDocViewer';
import ExportToolbar from '@/components/ExportToolbar';
import { Loader2, AlertCircle, FileText, Plus as PlusIcon } from 'lucide-react';
import './index.css';

function App() {
    const [services, setServices] = useState<ServiceItem[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const [spec, setSpec] = useState<OpenAPISpec | null>(null);
    const [tagGroups, setTagGroups] = useState<ParsedTagGroup[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Initial load
    useEffect(() => {
        const PROXY_PREFIX = 'http://localhost:3002/proxy/swagger?url=';
        const loaded = loadServices();

        // Data Migration: Strip proxy prefixes from existing services
        const sanitized = loaded.map(s => {
            if (s.baseUrl.startsWith(PROXY_PREFIX)) {
                try {
                    return { ...s, baseUrl: decodeURIComponent(s.baseUrl.replace(PROXY_PREFIX, '')) };
                } catch {
                    return { ...s, baseUrl: s.baseUrl.replace(PROXY_PREFIX, '') };
                }
            }
            return s;
        });

        if (sanitized.length === 0) {
            const sample = addService([], {
                name: 'auth',
                baseUrl: 'http://dev.console.trombone.okestro.cloud'
            });
            setServices(sample);
            setSelectedId(sample[0].id);
        } else {
            setServices(sanitized);
            if (sanitized.length > 0) {
                setSelectedId(sanitized[0].id);
            }
        }
    }, []);

    // Fetch spec when selection changes (Single or Multiple)
    useEffect(() => {
        if (checkedIds.length > 1) {
            const selectedServices = services.filter(s => checkedIds.includes(s.id));
            handleMergeFetch(selectedServices);
        } else {
            const current = services.find(s => s.id === selectedId);
            if (current) {
                handleFetch(current);
            } else {
                setSpec(null);
                setTagGroups([]);
            }
        }
    }, [selectedId, checkedIds, services]);

    const handleFetch = async (service: ServiceItem) => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchSwaggerSpec(service.baseUrl, service.name);
            setSpec(data);
            setTagGroups(parseSpecToTagGroups(data));
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Swagger 정보를 가져오는데 실패했습니다.');
            setSpec(null);
            setTagGroups([]);
        } finally {
            setLoading(false);
        }
    };

    const handleMergeFetch = async (targetServices: ServiceItem[]) => {
        setLoading(true);
        setError(null);
        try {
            const { fetchMultipleSpecs } = await import('@/utils/swaggerParser');
            const data = await fetchMultipleSpecs(targetServices);
            setSpec(data);
            setTagGroups(parseSpecToTagGroups(data));
        } catch (err: any) {
            console.error(err);
            setError(err.message || '복수 서비스 정보를 가져오는데 실패했습니다.');
            setSpec(null);
            setTagGroups([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAddService = (name: string, baseUrl: string) => {
        const PROXY_PREFIX = 'http://localhost:3002/proxy/swagger?url=';
        const cleanBase = baseUrl.startsWith(PROXY_PREFIX)
            ? decodeURIComponent(baseUrl.replace(PROXY_PREFIX, ''))
            : baseUrl;
        const updated = addService(services, { name, baseUrl: cleanBase });
        setServices(updated);
        setSelectedId(updated[updated.length - 1].id);
    };

    const handleRemoveService = (id: string) => {
        const updated = removeService(services, id);
        setServices(updated);
        setCheckedIds(prev => prev.filter(checkedId => checkedId !== id));
        if (selectedId === id) {
            setSelectedId(updated.length > 0 ? updated[0].id : null);
        }
    };

    const handleServiceChange = (newBaseUrl: string, newServicePath: string) => {
        const PROXY_PREFIX = 'http://localhost:3002/proxy/swagger?url=';
        const cleanBase = newBaseUrl.startsWith(PROXY_PREFIX)
            ? decodeURIComponent(newBaseUrl.replace(PROXY_PREFIX, ''))
            : newBaseUrl;

        if (selectedId) {
            const updated = updateService(services, selectedId, {
                baseUrl: cleanBase,
                name: newServicePath
            });
            setServices(updated);
        } else if (cleanBase && newServicePath) {
            const updated = addService(services, {
                name: newServicePath,
                baseUrl: cleanBase
            });
            setServices(updated);
            setSelectedId(updated[updated.length - 1].id);
        }
    };

    const handleCheck = (id: string, checked: boolean) => {
        if (checked) {
            setCheckedIds(prev => [...new Set([...prev, id])]);
        } else {
            setCheckedIds(prev => prev.filter(checkedId => checkedId !== id));
        }
    };

    // --- Export Handlers ---
    const handleExportPdf = async () => {
        if (!spec) return;
        try {
            const { generateApiHtml } = await import('@/utils/pdfExporter');
            const html = generateApiHtml(spec);
            const filename = `${spec?.info?.title || 'API'}_Docs.pdf`.replace(/[\/\\?%*:|"<>]/g, '_');

            const result = await (window as any).ipcRenderer.invoke('export-pdf', { html, filename });
            if (result.success) {
                console.log('PDF exported to:', result.filePath);
            } else if (result.reason !== 'canceled') {
                alert('PDF 저장 중 오류가 발생했습니다: ' + result.reason);
            }
        } catch (err: any) {
            console.error(err);
            alert('PDF 내보내기 실패: ' + err.message);
        }
    };

    const handleExportWord = async () => {
        if (!spec) return;
        try {
            console.log('[App] Starting Word generation...');
            const { generateWordDoc } = await import('@/utils/wordExporter');
            const buffer = await generateWordDoc(spec);

            if (!buffer || buffer.byteLength === 0) {
                throw new Error('Word document generation resulted in an empty buffer.');
            }

            const filename = `${spec?.info?.title || 'API'}_Docs.docx`.replace(/[\/\\?%*:|"<>]/g, '_');

            console.log(`[App] Exporting Word doc, buffer size: ${buffer.byteLength}`);
            const result = await (window as any).ipcRenderer.invoke('export-word', { docxBuffer: buffer, filename });
            if (result.success) {
                console.log('Word exported to:', result.filePath);
            } else if (result.reason !== 'canceled') {
                alert('Word 저장 중 오류가 발생했습니다: ' + result.reason);
            }
        } catch (err: any) {
            console.error('[App] Word Export Error:', err);
            alert('Word 내보내기 실패: ' + err.message);
        }
    };

    const handleExportMulti = () => {
        if (checkedIds.length === 0) {
            alert('내보낼 서비스를 선택해주세요.');
            return;
        }
        // If multiple are checked, handleExportPdf/Word will already use the merged spec
        // because our useEffect updates `spec` to the merged one.
        handleExportPdf();
    };

    const currentService = services.find(s => s.id === selectedId) || null;

    return (
        <Layout
            sidebar={
                <ServiceListPanel
                    services={services}
                    selectedServiceId={selectedId}
                    checkedServiceIds={checkedIds}
                    onSelect={(s) => setSelectedId(s.id)}
                    onCheck={handleCheck}
                    onAdd={handleAddService}
                    onRemove={handleRemoveService}
                />
            }
            topbar={
<UrlInputBar
                                    selectedService={currentService}
                                    onRefresh={() => currentService && handleFetch(currentService)}
                                    onServiceChange={handleServiceChange}
                                />
            }
        >
            <div className="h-full flex flex-col relative">
                {loading ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        <p className="text-sm font-medium animate-pulse">Swagger Spec Loading...</p>
                    </div>
                ) : error ? (
                    <div className="flex-1 p-10 overflow-y-auto">
                        <div className="border-2 border-red-500 bg-red-50 p-6 rounded shadow-lg max-w-4xl mx-auto">
                            <div className="flex items-center gap-4 text-red-600 mb-4">
                                <AlertCircle className="w-8 h-8" />
                                <h3 className="font-bold text-xl uppercase tracking-tight">Fetch Error</h3>
                            </div>
                            <div className="bg-black/90 p-4 rounded font-mono text-xs text-green-400 overflow-auto mb-6 shadow-inner">
                                <p className="opacity-70 mb-1">$ curl -X GET "{currentService ? `${currentService.baseUrl}/${currentService.name}/api/v3/api-docs` : ''}"</p>
                                <p className="text-red-400">Error: {error}</p>
                            </div>
                            <button
                                onClick={() => currentService && handleFetch(currentService)}
                                className="px-8 py-2 bg-red-600 text-white rounded font-bold hover:bg-red-700 transition-colors shadow-md"
                            >
                                RELOAD SPEC
                            </button>
                            <p className="mt-4 text-[10px] text-gray-400">
                                Tip: Check if the Swagger Proxy Server is running on port 3002 and the target URL is accessible.
                            </p>
                        </div>
                    </div>
                ) : spec ? (
                    <div className="flex-1 p-8 lg:p-12 overflow-y-auto bg-white">
                        <div className="mb-12 border-b-4 border-[#3b4151] pb-6">
                            <div className="flex flex-wrap items-end gap-x-4 gap-y-2 mb-4">
                                <h1 className="text-4xl font-bold text-[#3b4151] tracking-tight">
                                    {spec?.info?.title || 'Unknown API'}
                                </h1>
                                <span className="px-3 py-1 bg-[#7d8492] text-white text-[12px] font-bold rounded-full uppercase tracking-wider mb-1">
                                    v{spec?.info?.version || '1.0.0'}
                                </span>
                            </div>
                            {spec?.info?.description && (
                                <div className="mt-6 prose prose-slate max-w-none">
                                    <p className="text-lg text-[#3b4151] leading-relaxed opacity-90 italic">
                                        {spec?.info?.description || ''}
                                    </p>
                                </div>
                            )}
                        </div>
                        <ApiDocViewer spec={spec} tagGroups={tagGroups} />
                        <ExportToolbar
                            onExportPdf={handleExportPdf}
                            onExportWord={handleExportWord}
                            onExportMulti={handleExportMulti}
                            disabled={loading}
                        />
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-5 animate-in fade-in duration-700">
                        <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center border-2 border-dashed border-muted-foreground/20">
                            <FileText className="w-10 h-10 opacity-30" />
                        </div>
                        <div className="text-center space-y-2">
                            <h2 className="text-2xl font-black tracking-tighter text-foreground">Select a Service</h2>
                            <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                                Connect to a Swagger-enabled service to start analyzing and exporting documentation.
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                const btn = document.querySelector('[title="Add Service"]') as HTMLButtonElement;
                                btn?.click();
                            }}
                            className="mt-4 px-8 py-3 bg-primary text-primary-foreground rounded-full hover:opacity-90 font-bold shadow-xl shadow-primary/20 transition-all active:scale-95 flex items-center gap-2"
                        >
                            <PlusIcon className="w-5 h-5" />
                            Add Your First Service
                        </button>
                    </div>
                )}
            </div>
        </Layout>
    );
}

export default App;
