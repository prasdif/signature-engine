import React, { useRef } from 'react';
import { useDrag } from 'react-dnd';
import { ItemTypes } from '../constants';

const ResizableBox = ({ id, x, y, width, height, type, label, onResize, pageScale }) => {
    // Mock resize for prototype - in real app, use a lib like re-resizable

    return (
        <div
            style={{
                position: 'absolute',
                left: x, // These are in %
                top: y,  // These are in %
                width: width, // in px (or %)
                height: height,
                transform: 'translate(-50%, -50%)', // Center on drop
            }}
            className="group absolute bg-blue-100/50 border-2 border-blue-500 rounded flex items-center justify-center cursor-move"
        >
            <span className="text-xs font-bold text-blue-800 pointer-events-none">{label}</span>

            {/* Simple resize handle */}
            <div
                className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity"
                onMouseDown={(e) => {
                    e.stopPropagation();
                    onResize(id, e);
                }}
            />
        </div>
    );
};

export default ResizableBox;
