import React, { useState, useEffect } from 'react';
import type { VesselExperience } from '../types';
import { formatDisplayDate, parseDisplayDate, autoMaskDate } from '../utils';
import DatePicker from './DatePicker';

interface VesselFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (vesselData: Omit<VesselExperience, 'id'>) => void;
    vessel: VesselExperience | null;
    rankSuggestions: string[];
    flagSuggestions: string[];
    mainEngineSuggestions: string[];
    companySuggestions: string[];
}

const initialFormData: Omit<VesselExperience, 'id'> = {
    name: '',
    company: '',
    rank: '',
    image: '',
    serviceStart: '',
    serviceEnd: '',
    imo: '',
    flag: '',
    mainEngine: '',
    grtNrt: '',
    flyOutDate: '',
    flyInDate: '',
    passportUrl: '',
    cdcUrl: '',
    contractUrl: '',
    salarySlipUrl: '',
};

const mainFields: { key: keyof typeof initialFormData; label: string; type: string }[] = [
    { key: 'name', label: 'Vessel Name', type: 'text' },
    { key: 'company', label: 'Company Name', type: 'text' },
    { key: 'rank', label: 'Rank', type: 'text' },
    { key: 'image', label: 'Image URL', type: 'url' },
    { key: 'serviceStart', label: 'Service Start', type: 'date' },
    { key: 'serviceEnd', label: 'Service End', type: 'date' },
    { key: 'imo', label: 'IMO Number', type: 'text' },
    { key: 'flag', label: 'Flag', type: 'text' },
    { key: 'mainEngine', label: 'Main Engine', type: 'text' },
    { key: 'grtNrt', label: 'GRT / NRT', type: 'text' },
    { key: 'flyOutDate', label: 'Fly Out Date (from India)', type: 'date' },
    { key: 'flyInDate', label: 'Fly In Date (to India)', type: 'date' },
];

const docFields: { key: keyof typeof initialFormData; label: string }[] = [
    { key: 'passportUrl', label: 'Passport Document URL' },
    { key: 'cdcUrl', label: 'CDC Document URL' },
    { key: 'contractUrl', label: 'Contract Document URL' },
    { key: 'salarySlipUrl', label: 'Salary Slip Document URL' },
];


const VesselFormModal: React.FC<VesselFormModalProps> = ({
    isOpen,
    onClose,
    onSave,
    vessel,
    rankSuggestions,
    flagSuggestions,
    mainEngineSuggestions,
    companySuggestions
}) => {
    const [formData, setFormData] = useState(initialFormData);
    const [errors, setErrors] = useState<Partial<typeof initialFormData>>({});

    useEffect(() => {
        if (isOpen) {
            if (vessel) {
                const { id, ...vesselData } = vessel;
                setFormData({ ...initialFormData, ...vesselData });
            } else {
                setFormData(initialFormData);
            }
            setErrors({});
        }
    }, [isOpen, vessel]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let { name, value } = e.target;

        // Apply mask for date fields
        if (['serviceStart', 'serviceEnd', 'flyOutDate', 'flyInDate'].includes(name)) {
            value = autoMaskDate(value);
        }

        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validateForm = (): boolean => {
        const newErrors: Partial<typeof initialFormData> = {};
        let isValid = true;

        // Make company, flyIn/Out dates optional
        const requiredFields = mainFields.filter(f => f.key !== 'flyOutDate' && f.key !== 'flyInDate' && f.key !== 'company');

        requiredFields.forEach(({ key }) => {
            if (!formData[key]) {
                newErrors[key] = 'This field is required';
                isValid = false;
            }
        });

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validateForm()) {
            // Convert display dates back to ISO for storage
            const dataToSave = { ...formData };
            const toISO = (val: any) => (typeof val === 'string' && val.includes('-')) ? val : parseDisplayDate(val);
            if (dataToSave.serviceStart) dataToSave.serviceStart = toISO(dataToSave.serviceStart);
            if (dataToSave.serviceEnd) dataToSave.serviceEnd = toISO(dataToSave.serviceEnd);
            if (dataToSave.flyOutDate) dataToSave.flyOutDate = toISO(dataToSave.flyOutDate);
            if (dataToSave.flyInDate) dataToSave.flyInDate = toISO(dataToSave.flyInDate);

            onSave(dataToSave as Omit<VesselExperience, 'id'>);
        }
    };

    if (!isOpen) return null;

    const suggestionsMap = {
        rank: rankSuggestions,
        flag: flagSuggestions,
        mainEngine: mainEngineSuggestions,
        company: companySuggestions,
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div
                className="bg-black/80 backdrop-blur-md rounded-2xl p-6 md:p-8 border border-sky-800/50 glow-border w-full max-w-lg max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <h2 className="text-2xl font-bold text-white mb-6">{vessel ? 'Edit Vessel Experience' : 'Add New Vessel Experience'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {mainFields.map(({ key, label, type }) => {
                        const suggestions = suggestionsMap[key as keyof typeof suggestionsMap];
                        const isOptional = key === 'flyOutDate' || key === 'flyInDate' || key === 'company';
                        return (
                            <div key={key}>
                                <label htmlFor={key} className="block text-sm font-medium text-gray-300 mb-1">
                                    {label} {!isOptional && <span className="text-red-500">*</span>}
                                </label>
                                {type === 'date' ? (
                                    <DatePicker
                                        id={key}
                                        name={key}
                                        value={formData[key as keyof typeof formData] || ''}
                                        onChange={(val) => setFormData(prev => ({ ...prev, [key]: val }))}
                                        placeholder="dd/mm/yyyy"
                                        className={`w-full bg-gray-800/50 border ${errors[key] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                    />
                                ) : (
                                    <input
                                        type={type}
                                        id={key}
                                        name={key}
                                        value={formData[key as keyof typeof formData] || ''}
                                        onChange={handleChange}
                                        list={suggestions ? `${key}-suggestions` : undefined}
                                        autoComplete="off"
                                        className={`w-full bg-gray-800/50 border ${errors[key] ? 'border-red-500' : 'border-sky-800/50'} text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                    />
                                )}
                                {key === 'image' && (
                                    <p className="text-xs text-gray-500 mt-1">
                                        Paste a direct image link.
                                    </p>
                                )}
                                {key === 'flyOutDate' || key === 'flyInDate' ? (
                                    <p className="text-xs text-gray-500 mt-1">
                                        Optional. Used for NRI day calculation.
                                    </p>
                                ) : key === 'company' ? (
                                    <p className="text-xs text-gray-500 mt-1">Optional.</p>
                                ) : null}
                                {suggestions && (
                                    <datalist id={`${key}-suggestions`}>
                                        {suggestions.map(suggestion => <option key={suggestion} value={suggestion} />)}
                                    </datalist>
                                )}
                                {errors[key] && <p className="text-red-500 text-xs mt-1">{errors[key]}</p>}
                            </div>
                        )
                    })}

                    <div className="border-t border-sky-800/50 pt-4 mt-2">
                        <h3 className="text-lg font-semibold text-white mb-2">Vessel Documents (Optional)</h3>
                        <div className="space-y-4">
                            {docFields.map(({ key, label }) => (
                                <div key={key}>
                                    <label htmlFor={key} className="block text-sm font-medium text-gray-300 mb-1">
                                        {label}
                                    </label>
                                    <input
                                        type="url"
                                        id={key}
                                        name={key}
                                        value={formData[key as keyof typeof formData] || ''}
                                        onChange={handleChange}
                                        placeholder="https://..."
                                        className={`w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500`}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-gray-300 bg-gray-700 hover:bg-gray-600 transition-colors">
                            Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 rounded-lg text-white bg-sky-500 hover:bg-sky-600 transition-colors font-semibold">
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default VesselFormModal;