import React from 'react';
import { useDrag } from 'react-dnd';
import { ItemTypes } from '../constants';

const DraggableField = ({ type, icon, label }) => {
    const [{ isDragging }, drag] = useDrag(() => ({
        type: ItemTypes.FIELD,
        item: { type, label }, // Keep object for simple use case, it's fine.
        collect: (monitor) => ({
            isDragging: !!monitor.isDragging(),
        }),
    }));

    return (
        <div
            ref={drag}
            className={`flex items-center gap-3 p-3 mb-3 bg-white rounded-xl shadow-sm border border-gray-200 cursor-grab hover:shadow-md transition-all duration-200 hover:border-blue-400 ${isDragging ? 'opacity-50' : 'opacity-100'
                }`}
        >
            <div className="text-blue-500 bg-blue-50 p-2 rounded-lg">
                {icon}
            </div>
            <span className="font-semibold text-gray-700">{label}</span>
        </div>
    );
};

export default DraggableField;
