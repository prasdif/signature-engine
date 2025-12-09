
import React, { useState, useRef, useEffect } from 'react';
import { useDrop } from 'react-dnd';
import { Page } from 'react-pdf';
import { ItemTypes } from '../constants';

const PDFPageWrapper = ({ pageNumber, scale, onDrop, droppedItems, removeDroppedItem }) => {
    const pageRef = useRef(null);

    const [{ isOver, canDrop }, drop] = useDrop(() => ({
        accept: ItemTypes.FIELD,
        drop: (item, monitor) => {
            const offset = monitor.getClientOffset();
            const boundingRect = pageRef.current.getBoundingClientRect();

            if (offset && boundingRect) {
                const x = offset.x - boundingRect.left;
                const y = offset.y - boundingRect.top;

                // Convert to Percentage and Clamp
                const xPercent = Math.max(0, Math.min(100, (x / boundingRect.width) * 100));
                const yPercent = Math.max(0, Math.min(100, (y / boundingRect.height) * 100));

                console.log(`Drop Detected on Page ${pageNumber}! Raw: ${x},${y} Rect: ${boundingRect.width}x${boundingRect.height} -> %: ${xPercent},${yPercent}`);
                onDrop(pageNumber, { x: xPercent, y: yPercent }, item);
            }
        },
        collect: (monitor) => ({
            isOver: !!monitor.isOver(),
            canDrop: !!monitor.canDrop(),
        }),
    }));

    return (
        <div
            className="relative mb-4 transition-all duration-200 ease-in-out"
            style={{
                minHeight: '200px',
                minWidth: '100%'
            }}
        >
            <div ref={pageRef} className="relative inline-block shadow-lg">
                {/* PDF Page */}
                <div className="pointer-events-none">
                    <Page
                        pageNumber={pageNumber}
                        scale={scale}
                        renderTextLayer={false}
                        renderAnnotationLayer={false}
                        loading={<div className="h-[600px] w-full flex items-center justify-center text-gray-400">Loading Page...</div>}
                    />
                </div>

                {/* Drop Zone Overlay - Ensures reliable drop detection over the canvas */}
                <div
                    ref={drop}
                    className={`absolute inset-0 z-20 transition-colors ${isOver ? 'bg-blue-500/20 ring-2 ring-blue-500' : 'bg-transparent'}`}
                    style={{ pointerEvents: 'auto' }}
                />

                {/* Dropped Items */}
                {droppedItems.map((item, idx) => (
                    <div
                        key={item.id || idx}
                        style={{
                            position: 'absolute',
                            left: `${item.x}%`,
                            top: `${item.y}%`,
                            width: item.width ? `${item.width}px` : '150px',
                            height: item.height ? `${item.height}px` : '60px',
                            transform: 'translate(-50%, -50%)',
                            zIndex: 50 // High Z-Index to stay on top
                        }}
                        className="pointer-events-auto group flex items-center justify-center bg-blue-100/80 backdrop-blur-sm border-2 border-blue-600 rounded cursor-move hover:bg-blue-200 transition-colors shadow-sm"
                    >
                        <span className="text-xs font-bold text-blue-900 drop-shadow-sm select-none pointer-events-none">{item.type}</span>
                        <button
                            onClick={(e) => { e.stopPropagation(); removeDroppedItem(item.id); }}
                            className="absolute -top-3 -right-3 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                        >
                            ×
                        </button>
                        {/* Resize handle (Visual Only for now) */}
                        <div className="absolute bottom-0 right-0 w-3 h-3 cursor-se-resize opacity-0 group-hover:opacity-50 border-blue-400 border-b-2 border-r-2 rounded-br-sm"></div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PDFPageWrapper;
