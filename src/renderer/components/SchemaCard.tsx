import React, { useState } from 'react';
import { OpenAPISpec } from '@/types/swagger';
import { cn } from '@/utils/cn';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { schemaToString } from '@/utils/swaggerParser';

interface SchemaCardProps {
    name: string;
    schema: any;
    spec: OpenAPISpec;
}

const SchemaCard: React.FC<SchemaCardProps> = ({ name, schema, spec }) => {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <div className="border border-[#e8e8e8] rounded-sm overflow-hidden mb-2 bg-white shadow-sm">
            {/* Header */}
            <div
                className="flex items-center gap-2 px-4 py-2 cursor-pointer select-none bg-[#fafafa] hover:bg-[#f2f2f2] transition-colors"
                onClick={() => setIsOpen(!isOpen)}
            >
                {isOpen ? <ChevronUp className="w-3 h-3 text-[#3b4151]" /> : <ChevronDown className="w-3 h-3 text-[#3b4151]" />}
                <span className="text-sm font-bold text-[#3b4151] font-mono">{name}</span>
            </div>

            {/* Body */}
            {isOpen && (
                <div className="p-4 bg-white border-t border-[#e8e8e8]">
                    <pre className="text-xs p-4 bg-[#212529] text-[#49cc90] rounded shadow-inner font-mono overflow-auto max-h-[500px] select-all">
                        {schemaToString(schema, spec)}
                    </pre>
                    {schema.description && (
                        <p className="mt-3 text-xs text-gray-500 italic">
                            {schema.description}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default SchemaCard;
