import React, { useState, useEffect } from 'react';
import { formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';
import type { Holding } from '../types';

interface HoldingFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (holdingData: Omit<Holding, 'id'>) => void;
    holding: Holding | null;
}

const initialFormData: Omit<Holding, 'id'> = {
    name: '',
    symbol: '',
    type: 'Equity',
    quantity: 0,
    purchasePrice: 0,
    purchaseDate: '',
};

const HoldingFormModal: React.FC<HoldingFormModalProps> = ({ isOpen, onClose, onSave, holding }) => {
    const [formData, setFormData] = useState(initialFormData);
    const [errors, setErrors] = useState<Partial<Record<keyof typeof initialFormData, string>>>({});

    useEffect(() => {
        if (isOpen) {
            if (holding) {
                const { id, ...holdingData } = holding;
                setFormData({ ...initialFormData, ...holdingData });
            } else {
                setFormData(initialFormData);
            }
            setErrors({});
        }
    }, [isOpen, holding]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        let { name, value } = e.target;

        if (name === 'purchaseDate') {
            value = autoMaskDate(value);
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validateForm = (): boolean => {
        const newErrors: Partial<Record<keyof typeof initialFormData, string>> = {};
        if (!formData.name) newErrors.name = 'Instrument name is required';
        if (!formData.symbol) newErrors.symbol = 'Symbol or Ticker is required';
        if (!formData.quantity || Number(formData.quantity) <= 0) newErrors.quantity = 'Quantity must be greater than 0';
        if (!formData.purchasePrice || Number(formData.purchasePrice) <= 0) newErrors.purchasePrice = 'Purchase price must be greater than 0';
        if (!formData.purchaseDate) newErrors.purchaseDate = 'Purchase date is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validateForm()) {
            const dataToSave = { ...formData };
            if (dataToSave.purchaseDate) dataToSave.purchaseDate = parseDisplayDate(dataToSave.purchaseDate);
            onSave(dataToSave as Omit<Holding, 'id'>);
        }
    };

    if (!isOpen) return null;

    const fields = [
        { key: 'name', label: 'Instrument Name', type: 'text' },
        { key: 'symbol', label: 'Symbol / Ticker', type: 'text' },
        { key: 'quantity', label: 'Quantity', type: 'number' },
        { key: 'purchasePrice', label: 'Average Purchase Price', type: 'number' },
        { key: 'purchaseDate', label: 'Purchase Date', type: 'date' },
    ];


    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-6">{holding ? 'Edit Holding' : 'Add New Holding'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="type" className="block text-sm font-medium text-gray-300 mb-1">Type</label>
                        <select
                            id="type"
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                            <option value="Equity">Equity</option>
                            <option value="Mutual Fund">Mutual Fund</option>
                        </select>
                    </div>

                    {fields.map(({ key, label, type }) => (
                        <div key={key}>
                            <label htmlFor={key} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
                            {type === 'date' ? (
                                <DatePicker
                                    id={key}
                                    name={key}
                                    value={formData[key as keyof typeof formData] ? String(formData[key as keyof typeof formData]) : ''}
                                    onChange={(val) => setFormData(prev => ({ ...prev, [key]: val }))}
                                    placeholder="dd/mm/yyyy"
                                    className={`w-full bg-gray-800/50 border ${errors[key as keyof typeof errors] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                />
                            ) : (
                                <input
                                    type={type}
                                    id={key}
                                    name={key}
                                    value={formData[key as keyof typeof formData] || ''}
                                    onChange={handleChange}
                                    step={type === 'number' ? 'any' : undefined}
                                    className={`w-full bg-gray-800/50 border ${errors[key as keyof typeof errors] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                />
                            )}
                            {errors[key as keyof typeof errors] && <p className="text-red-500 text-xs mt-1">{errors[key as keyof typeof errors]}</p>}
                        </div>
                    ))}

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold">
                            Save Holding
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default HoldingFormModal;
