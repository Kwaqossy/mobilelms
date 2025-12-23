import React from 'react';
import { FaPlus, FaLaptop } from 'react-icons/fa';
import { Button, CollapsibleSection } from './ui';
import NodeItem, { type Node } from './NodeItem';

interface NodeListProps {
    nodes: Node[];
    onAddNode: () => void;
    onNodeClick: (id: number) => void;
}

const ClientNodeList: React.FC<NodeListProps> = ({ nodes, onAddNode, onNodeClick }) => {
    return (
        <CollapsibleSection
            title={`Komputery (${nodes.length})`}
            defaultOpen={false}
            icon={<FaLaptop />}
        >
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--spacing-3)' }}>
                <Button
                    variant="success"
                    size="sm"
                    onClick={onAddNode}
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
                >
                    <FaPlus size={12} /> Dodaj
                </Button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                {nodes.map((node) => (
                    <NodeItem
                        key={node.id}
                        node={node}
                        onClick={() => onNodeClick(node.id)}
                    />
                ))}
                {nodes.length === 0 && (
                    <div style={{
                        textAlign: 'center',
                        padding: 'var(--spacing-6)',
                        backgroundColor: 'var(--color-surface-secondary)',
                        borderRadius: 'var(--border-radius-md)',
                        color: 'var(--color-text-secondary)'
                    }}>
                        Brak komputerów podłączonych do tego klienta.
                    </div>
                )}
            </div>
        </CollapsibleSection>
    );
};

export default ClientNodeList;
