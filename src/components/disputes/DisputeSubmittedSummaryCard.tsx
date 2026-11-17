import React from 'react';
import type { DisputeProfessionalResponse } from '../../types/dispute';
import { Image as ImageIcon, MessageSquare, FileText } from 'lucide-react';

interface DisputeSubmittedSummaryCardProps {
  response: DisputeProfessionalResponse;
}

export const DisputeSubmittedSummaryCard: React.FC<DisputeSubmittedSummaryCardProps> = ({
  response,
}) => {
  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1).replace('.', ',')} MB`;
  };

  return (
    <div className="space-y-4 text-left">
      {/* Descargo */}
      <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-1.5">
          <FileText className="w-4 h-4 text-gray-500" />
          <span>Tu descargo</span>
        </div>
        <p className="text-xs text-gray-700 leading-relaxed italic">
          "{response.descargo}"
        </p>
      </div>

      {/* Fotos */}
      {response.photos && response.photos.length > 0 && (
        <div className="space-y-2">
          {response.photos.map((photo) => (
            <div
              key={photo.id}
              className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ImageIcon className="w-4 h-4 text-gray-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-gray-800 truncate">
                    {photo.fileName}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {formatFileSize(photo.fileSizeBytes)} • {photo.label || 'Evidencia'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Registro de Chat */}
      {response.chatLog && (
        <div className="bg-gray-50/80 rounded-xl p-4 border border-gray-100">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-1.5">
            <MessageSquare className="w-4 h-4 text-gray-500" />
            <span>Registro de chat incluido</span>
          </div>
          <pre className="text-xs text-gray-600 font-sans whitespace-pre-wrap leading-relaxed">
            {response.chatLog}
          </pre>
        </div>
      )}
    </div>
  );
};
