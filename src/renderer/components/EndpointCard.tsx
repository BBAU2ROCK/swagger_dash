import React, { useState } from 'react';
import { ParsedEndpoint, OpenAPISpec, HttpMethod } from '@/types/swagger';
import { cn } from '@/utils/cn';
import { ChevronDown, ChevronUp, Box } from 'lucide-react';
import { schemaToString } from '@/utils/swaggerParser';

interface EndpointCardProps {
    endpoint: ParsedEndpoint;
    spec: OpenAPISpec;
}

const EndpointCard: React.FC<EndpointCardProps> = ({ endpoint, spec }) => {
    const [isOpen, setIsOpen] = useState(true);
    const { method, path, operation } = endpoint;

    // Standard Swagger UI Colors
    const theme = {
        get: {
            border: 'border-[#61affe]',
            bg: 'bg-[rgba(97,175,254,0.1)]',
            methodBg: 'bg-[#61affe]',
        },
        post: {
            border: 'border-[#49cc90]',
            bg: 'bg-[rgba(73,204,144,0.1)]',
            methodBg: 'bg-[#49cc90]',
        },
        put: {
            border: 'border-[#fca130]',
            bg: 'bg-[rgba(252,161,48,0.1)]',
            methodBg: 'bg-[#fca130]',
        },
        delete: {
            border: 'border-[#f93e3e]',
            bg: 'bg-[rgba(249,62,62,0.1)]',
            methodBg: 'bg-[#f93e3e]',
        },
        patch: {
            border: 'border-[#50e3c2]',
            bg: 'bg-[rgba(80,227,194,0.1)]',
            methodBg: 'bg-[#50e3c2]',
        },
        options: {
            border: 'border-[#0d5aa7]',
            bg: 'bg-[rgba(13,90,167,0.1)]',
            methodBg: 'bg-[#0d5aa7]',
        },
        head: {
            border: 'border-[#9012fe]',
            bg: 'bg-[rgba(144,18,254,0.1)]',
            methodBg: 'bg-[#9012fe]',
        }
    }[method as HttpMethod] || {
        border: 'border-gray-500',
        bg: 'bg-gray-100',
        methodBg: 'bg-gray-500',
    };

    return (
        <div className={cn(
            "border rounded-sm overflow-hidden mb-4 transition-all",
            theme.border,
            isOpen ? "bg-white" : theme.bg
        )}>
            {/* Header / Summary */}
            <div
                className="flex items-center gap-3 px-4 py-1.5 cursor-pointer select-none"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className={cn(
                    "w-20 py-1.5 rounded-sm text-center text-xs font-bold text-white uppercase shadow-sm",
                    theme.methodBg
                )}>
                    {method}
                </div>

                <div className="flex-1 flex items-center gap-3 overflow-hidden">
                    <span className="text-[#3b4151] font-bold font-mono text-sm truncate">
                        {path}
                    </span>
                    <span className="text-xs text-[#3b4151] opacity-80 truncate hidden sm:inline">
                        {operation.summary}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {operation.deprecated && (
                        <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200 font-bold uppercase">Deprecated</span>
                    )}
                    {isOpen ? <ChevronUp className="w-4 h-4 text-[#3b4151]" /> : <ChevronDown className="w-4 h-4 text-[#3b4151]" />}
                </div>
            </div>

            {/* Expanded Content */}
            {isOpen && (
                <div className="border-t border-inherit p-6 space-y-8 bg-white">
                    {/* Description Section */}
                    {(operation.description || operation.summary) && (
                        <div className="space-y-2">
                            <h4 className="text-sm font-bold text-[#3b4151]">Description</h4>
                            <p className="text-sm text-[#3b4151] leading-relaxed">
                                {operation.description || operation.summary}
                            </p>
                        </div>
                    )}

                    {/* Parameters Table */}
                    {operation.parameters && operation.parameters.length > 0 && (
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-[#3b4151]">Parameters</h4>
                            <div className="overflow-hidden border border-[#e8e8e8] rounded-sm">
                                <table className="w-full text-xs text-left border-collapse">
                                    <thead className="bg-[#fafafa] border-b border-[#e8e8e8]">
                                        <tr>
                                            <th className="px-4 py-3 font-bold text-[#3b4151]">Name</th>
                                            <th className="px-4 py-3 font-bold text-[#3b4151]">In</th>
                                            <th className="px-4 py-3 font-bold text-[#3b4151]">Type</th>
                                            <th className="px-4 py-3 font-bold text-[#3b4151]">Description</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#e8e8e8]">
                                        {operation.parameters.map((p, i) => (
                                            <tr key={i}>
                                                <td className="px-4 py-3">
                                                    <div className="font-bold text-[#3b4151]">{p.name}</div>
                                                    {p.required && <div className="text-[10px] text-red-500 font-bold mt-1">* required</div>}
                                                </td>
                                                <td className="px-4 py-3 italic text-gray-500">{p.in}</td>
                                                <td className="px-4 py-3 font-mono text-blue-600">
                                                    {p.schema ? schemaToString(p.schema, spec) : 'any'}
                                                </td>
                                                <td className="px-4 py-3 text-gray-600">{p.description || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Request Body Section */}
                    {operation.requestBody && (
                        <div className="space-y-4">
                            <h4 className="text-sm font-bold text-[#3b4151]">RequestBody</h4>
                            <div className="p-4 bg-[#f8f9fa] rounded-sm border border-[#e8e8e8]">
                                {Object.entries(operation.requestBody.content).map(([mType, content], i) => (
                                    <div key={i} className="space-y-2">
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500 uppercase">
                                            <Box className="w-3 h-3" />
                                            {mType}
                                        </div>
                                        {content.schema && (
                                            <pre className="text-xs p-4 bg-[#212529] text-[#49cc90] rounded shadow-inner font-mono overflow-auto max-h-80 select-all">
                                                {schemaToString(content.schema, spec)}
                                            </pre>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Responses Section */}
                    <div className="space-y-4">
                        <h4 className="text-sm font-bold text-[#3b4151]">Responses</h4>
                        <div className="space-y-3">
                            {Object.entries(operation.responses).map(([code, res], i) => (
                                <div key={i} className="border border-[#e8e8e8] rounded-sm bg-[#fafafa] p-4">
                                    <div className="flex items-center gap-4">
                                        <span className={cn(
                                            "min-w-[50px] text-center text-xs font-bold px-2 py-1 rounded-sm text-white",
                                            code.startsWith('2') ? "bg-[#49cc90]" :
                                                code.startsWith('4') ? "bg-[#fca130]" :
                                                    code.startsWith('5') ? "bg-[#f93e3e]" : "bg-gray-400"
                                        )}>
                                            {code}
                                        </span>
                                        <span className="text-sm text-[#3b4151] font-medium">{res.description}</span>
                                    </div>
                                    {res.content && Object.entries(res.content).map(([mType, content], j) => (
                                        <div key={j} className="mt-4 pl-4 border-l-2 border-[#e8e8e8]">
                                            <div className="text-[10px] font-bold text-gray-400 uppercase mb-2">{mType}</div>
                                            {content.schema && (
                                                <pre className="text-xs p-3 bg-[#f8f9fa] rounded border border-[#e8e8e8] font-mono overflow-auto max-h-64">
                                                    {schemaToString(content.schema, spec)}
                                                </pre>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EndpointCard;
