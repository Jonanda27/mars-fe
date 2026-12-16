import React, { useState } from 'react';
import { MapPin, AlertCircle, Loader2, Save, HelpCircle } from 'lucide-react';
import dayjs from 'dayjs';
import { Step2AssetFormProps } from './step2/types';
import { calculateAircraftArea } from './step2/utils';
import { HangarFormSection } from './step2/HangarFormSection';
import { RoomFormSection } from './step2/RoomFormSection';
import { PilihLayananTutorial } from './step2/PilihLayananTutorial';

// Re-export for backward compatibility
export { calculateAircraftArea, PilihLayananTutorial };
export type { Step2AssetFormProps };

export const Step2AssetForm: React.FC<Step2AssetFormProps> = ({
  formData,
  setFormData,
  specificNeeds,
  setSpecificNeeds,
  availableAssets,
  tenantAircrafts,
  assetCapacity,
  isExtension,
  roomZone,
  setRoomZone,
  roomType,
  setRoomType,
  roomAC,
  setRoomAC,
  masterAircraftTypes,
  handleChange,
  handleNeedsChange,
  handleSubmitDetails,
  saving,
  setShowAircraftModal,
}) => {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const appTypeLower = formData.application_type.toLowerCase();
  const isHangar = appTypeLower.includes('hanggar') || appTypeLower.includes('apron');

  const calculateRequiredArea = () => {
    return specificNeeds.aircraft_ids.reduce((acc, idStr) => {
      const aircraft = tenantAircrafts.find(a => a.id.toString() === idStr);
      return acc + (aircraft ? calculateAircraftArea(aircraft, masterAircraftTypes) : 0);
    }, 0);
  };

  const calculateTotalMalam = () => {
    if (specificNeeds.location_segments && specificNeeds.location_segments.length > 0) {
      return specificNeeds.location_segments.reduce((sum, seg) => {
        if (!seg.start_date || !seg.end_date) return sum;
        return sum + Math.max(0, dayjs(seg.end_date).diff(dayjs(seg.start_date), 'day'));
      }, 0);
    }
    if (formData.start_date && formData.end_date) {
      const start = dayjs(formData.start_date);
      const end = dayjs(formData.end_date);
      const diff = end.diff(start, 'day');
      return Math.max(0, diff);
    }
    return 0;
  };

  const requiredArea = calculateRequiredArea();
  const isOverCapacity = assetCapacity?.isHangar && requiredArea > assetCapacity.remainingArea;
  const totalMalam = calculateTotalMalam();
  const selectedAssetIds =
    formData.asset_ids && formData.asset_ids.length > 0
      ? formData.asset_ids
      : formData.asset_id
        ? [formData.asset_id]
        : [];
  const selectedAssets = availableAssets.filter(a => selectedAssetIds.includes(a.id.toString()));
  const selectedAsset = selectedAssets[0] || availableAssets.find(a => a.id.toString() === formData.asset_id);

  const segments = specificNeeds.location_segments || [];
  const isHybridActive = isHangar && (appTypeLower.includes('hybrid') || segments.length > 0);
  const hasRequiredAsset = isHybridActive
    ? segments.length > 0 && segments.every(s => Boolean(s.asset_id && s.start_date && s.end_date))
    : Boolean(formData.asset_id);
  const hasInvalidHybridDates =
    isHybridActive &&
    segments.some((seg, idx) => {
      const invalidRange = Boolean(seg.start_date && seg.end_date && !dayjs(seg.end_date).isAfter(dayjs(seg.start_date)));
      const prevEnd = idx > 0 ? segments[idx - 1].end_date : '';
      const overlap = Boolean(prevEnd && seg.start_date && dayjs(seg.start_date).isBefore(dayjs(prevEnd)));
      return invalidRange || overlap;
    });

  return (
    <>
      <form onSubmit={handleSubmitDetails} className="bg-white border-t-[3px] border-[#3c8dbc] shadow-sm rounded-none mb-8">
        <div className="p-4 border-b border-[#f4f4f4] bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-[16px] text-[#444] font-bold flex items-center mb-1">
              <MapPin className="w-5 h-5 mr-2 text-[#3c8dbc]" /> Lengkapi Detail Layanan Sewa
            </h3>
            <p className="text-[13px] text-slate-500 ml-7">Surat Anda telah disetujui. Silakan pilih aset dan jadwalkan penyewaan.</p>
          </div>
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="bg-white border border-[#3c8dbc] text-[#3c8dbc] hover:bg-blue-50 px-3 py-1.5 text-[12px] font-semibold transition-colors flex items-center rounded-sm cursor-pointer shadow-2xs"
            title="Buka panduan & tutorial Langkah 4: Pilih Layanan"
          >
            <HelpCircle className="w-4 h-4 mr-1.5 text-[#3c8dbc]" />
            Panduan Langkah
          </button>
        </div>
        
      <div className="p-6 md:p-8">
        {isHangar ? (
          <HangarFormSection
            formData={formData}
            handleChange={handleChange}
            availableAssets={availableAssets}
            selectedAsset={selectedAsset}
            assetCapacity={assetCapacity}
            isOverCapacity={isOverCapacity}
            requiredArea={requiredArea}
            isExtension={isExtension}
            totalMalam={totalMalam}
            specificNeeds={specificNeeds}
            setSpecificNeeds={setSpecificNeeds}
            handleNeedsChange={handleNeedsChange}
            tenantAircrafts={tenantAircrafts}
            masterAircraftTypes={masterAircraftTypes}
            setShowAircraftModal={setShowAircraftModal}
          />
        ) : (
          <RoomFormSection
            formData={formData}
            setFormData={setFormData}
            handleChange={handleChange}
            availableAssets={availableAssets}
            selectedAsset={selectedAsset}
            selectedAssets={selectedAssets}
            isExtension={isExtension}
            roomZone={roomZone}
            setRoomZone={setRoomZone}
            roomType={roomType}
            setRoomType={setRoomType}
            roomAC={roomAC}
            setRoomAC={setRoomAC}
            totalMalam={totalMalam}
            specificNeeds={specificNeeds}
            handleNeedsChange={handleNeedsChange}
          />
        )}

        {/* Actions */}
        <div className="pt-6 border-t border-slate-200 mt-6">
          {isHangar && specificNeeds.aircraft_ids.length === 0 && (
            <div className="flex justify-end mb-4">
              <div className="flex items-center text-red-600 bg-red-50 px-4 py-2.5 rounded-none border border-red-200 shadow-sm max-w-lg">
                <AlertCircle className="w-5 h-5 mr-2.5 flex-shrink-0" />
                <p className="text-[13px] font-medium leading-tight">
                  Anda wajib menambahkan dan mencentang minimal 1 armada pesawat untuk menyewa fasilitas Hanggar.
                </p>
              </div>
            </div>
          )}
          {isHangar && isOverCapacity && specificNeeds.aircraft_ids.length > 0 && (
            <div className="flex justify-end mb-4">
              <div className="flex items-center text-red-600 bg-red-50 px-4 py-2.5 rounded-none border border-red-200 shadow-sm max-w-lg">
                <AlertCircle className="w-5 h-5 mr-2.5 flex-shrink-0" />
                <p className="text-[13px] font-medium leading-tight">
                  Total luas armada pesawat yang dipilih melebihi sisa kapasitas Hanggar yang tersedia.
                </p>
              </div>
            </div>
          )}
          {!isHangar && !formData.asset_id && (
            <div className="flex justify-end mb-4">
              <div className="flex items-center text-amber-700 bg-amber-50 px-4 py-2.5 rounded-none border border-amber-200 shadow-sm max-w-lg">
                <AlertCircle className="w-5 h-5 mr-2.5 flex-shrink-0" />
                <p className="text-[13px] font-medium leading-tight">
                  Silakan pilih preferensi ruangan dan klik salah satu ruangan yang tersedia sebelum melanjutkan.
                </p>
              </div>
            </div>
          )}
          <div className="flex justify-end" data-tour="tour-step4-btn-simpan">
            <button 
              type="submit" 
              disabled={saving || !hasRequiredAsset || hasInvalidHybridDates || (isHangar && isOverCapacity) || (isHangar && specificNeeds.aircraft_ids.length === 0)}
              className="bg-[#3c8dbc] hover:bg-[#367fa9] text-white py-2.5 px-8 rounded-none text-[14px] font-bold transition-all shadow-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Simpan Detail Layanan
            </button>
          </div>
        </div>
      </div>
    </form>

    {/* Modal & Spotlight Tour Tutorial Langkah 4 */}
    <PilihLayananTutorial
      isOpen={tutorialOpen}
      onClose={() => setTutorialOpen(false)}
      isHangar={isHangar}
      defaultMode="tour"
    />
  </>
  );
};

export default Step2AssetForm;
