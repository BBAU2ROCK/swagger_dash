import React from 'react';
import { ParsedTagGroup, OpenAPISpec } from '@/types/swagger';
import EndpointCard from './EndpointCard';
import SchemaCard from './SchemaCard';

interface ApiDocViewerProps {
    spec: OpenAPISpec;
    tagGroups: ParsedTagGroup[];
}

const ApiDocViewer: React.FC<ApiDocViewerProps> = ({ spec, tagGroups }) => {
    const schemas = spec.components?.schemas || {};
    const schemaEntries = Object.entries(schemas);

    return (
        <div className="space-y-12 pb-24">
            {tagGroups.map((group) => (
                <section key={group.tag} className="space-y-4">
                    {/* Tag Header: Simple and Bold like Swagger UI */}
                    <div className="flex items-baseline gap-4 py-4 border-b-2 border-[#3b4151]">
                        <h2 className="text-2xl font-bold text-[#3b4151] tracking-tight">
                            {group.tag}
                        </h2>
                        {group.description && (
                            <p className="text-sm text-[#3b4151] opacity-70 font-medium italic">
                                {group.description}
                            </p>
                        )}
                        <div className="ml-auto text-[10px] font-bold text-gray-400 uppercase tracking-widest px-2 py-0.5 border border-gray-200 rounded">
                            {group.endpoints.length} operations
                        </div>
                    </div>

                    <div className="mt-6">
                        {group.endpoints.map((ep, idx) => (
                            <EndpointCard
                                key={`${ep.path}-${ep.method}-${idx}`}
                                endpoint={ep}
                                spec={spec}
                            />
                        ))}
                    </div>
                </section>
            ))}

            {/* Schemas Section */}
            {schemaEntries.length > 0 && (
                <section className="space-y-6 pt-12">
                    <div className="flex items-baseline gap-4 py-4 border-b-2 border-[#3b4151]">
                        <h2 className="text-2xl font-bold text-[#3b4151] tracking-tight">
                            Schemas
                        </h2>
                        <div className="ml-auto text-[10px] font-bold text-gray-400 uppercase tracking-widest px-2 py-0.5 border border-gray-200 rounded">
                            {schemaEntries.length} models
                        </div>
                    </div>

                    <div className="mt-6 space-y-2">
                        {schemaEntries.map(([name, schema]) => (
                            <SchemaCard
                                key={name}
                                name={name}
                                schema={schema}
                                spec={spec}
                            />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default ApiDocViewer;
