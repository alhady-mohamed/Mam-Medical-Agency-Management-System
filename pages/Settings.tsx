import React, { useState, useEffect } from 'react';
import { useData } from '../services/dataService';
import { COLOR_PRESETS, getInitialsAvatar } from '../constants';
import { Moon, Sun, Monitor, Check, Camera, User, Mail, Briefcase, Save, Lock, Image as ImageIcon, Globe, LifeBuoy, MessageCircle, FileText, HelpCircle, Settings as SettingsIcon, Upload, Trash2, Loader2, HeartPulse, X, Database, Bell } from 'lucide-react';
import { Button } from '../components/ui';

export const Settings = () => {
  const { 
    theme, setThemeMode, setPrimaryColor, setSystemLanguage, 
    userProfile, updateUserProfile, hasPower, 
    isLandingPageEnabled, setLandingPageEnabled, 
    universityInfo, setUniversityInfo, logAction, t 
  } = useData();

  const isRTL = theme?.language === 'ar';

  const [activeTab, setActiveTab] = useState<'personal' | 'appearance' | 'system' | 'institution'>('personal');
  const [showToggleToast, setShowToggleToast] = useState(false);
  const [formData, setFormData] = useState(userProfile);
  const [isSaved, setIsSaved] = useState(false);
  const [instData, setInstData] = useState(universityInfo);
  const [isInstSaved, setIsInstSaved] = useState(false);
  const [isPhotoSaving, setIsPhotoSaving] = useState(false);
  const [photoSavedToast, setPhotoSavedToast] = useState<string | null>(null);

  // Security Check: Only Administrators (MANAGEMENT power) can change registry identity (Name/Email)
  const canEditIdentityMetadata = hasPower('MANAGEMENT');

  useEffect(() => {
    setFormData(userProfile);
  }, [userProfile]);

  useEffect(() => {
    setInstData(universityInfo);
  }, [universityInfo]);

  // Helper to resize and compress avatar image for fast and reliable database storage
  const resizeImage = (file: File, maxDim = 320): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsPhotoSaving(true);
        const compressedBase64 = await resizeImage(file, 320);
        const updated = { ...formData, avatarUrl: compressedBase64 };
        setFormData(updated);
        // Save immediately to Firestore database and user state
        updateUserProfile(updated);
        logAction('UPDATE', 'Profile Photo', `Uploaded new profile photo for user: ${formData.name}`, 'User Settings -> Profile Media');
        setIsPhotoSaving(false);
        setPhotoSavedToast(t('photoSavedSuccessMsg'));
        setTimeout(() => setPhotoSavedToast(null), 3500);
      } catch (err) {
        console.error('Error processing image:', err);
        setIsPhotoSaving(false);
      }
    }
  };

  const handleRemovePhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    const updated = { ...formData, avatarUrl: '' };
    setFormData(updated);
    updateUserProfile(updated);
    logAction('DELETE', 'Profile Photo', `Removed profile photo for user: ${formData.name}`, 'User Settings -> Profile Media');
    setPhotoSavedToast(t('photoRemovedSuccessMsg'));
    setTimeout(() => setPhotoSavedToast(null), 3500);
  };

  const handleToggleLanding = () => {
    if (!hasPower('MANAGEMENT')) return;
    setLandingPageEnabled(!isLandingPageEnabled);
    setShowToggleToast(true);
    setTimeout(() => setShowToggleToast(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleInstImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const updated = { ...instData, logoUrl: reader.result as string };
        setInstData(updated);
        setUniversityInfo(updated);
        logAction('UPDATE', 'Institution Logo', `Uploaded official medical center logo for ${instData?.name || 'Medical Center'}`, 'Settings -> Medical Center Identity');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveInstLogo = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = { ...instData, logoUrl: '' };
    setInstData(updated);
    setUniversityInfo(updated);
    logAction('DELETE', 'Institution Logo', `Removed official medical center logo for ${instData?.name || 'Medical Center'}`, 'Settings -> Medical Center Identity');
  };

  const handleHeaderImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const updated = { ...instData, headerImageUrl: reader.result as string };
        setInstData(updated);
        setUniversityInfo(updated);
        logAction('UPDATE', 'Document Header Banner', 'Uploaded document header banner template', 'Settings -> Document Assets');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveHeaderImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = { ...instData, headerImageUrl: '' };
    setInstData(updated);
    setUniversityInfo(updated);
    logAction('DELETE', 'Document Header Banner', 'Removed document header banner template', 'Settings -> Document Assets');
  };

  const handleFooterImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const updated = { ...instData, footerImageUrl: reader.result as string };
        setInstData(updated);
        setUniversityInfo(updated);
        logAction('UPDATE', 'Document Footer Banner', 'Uploaded document footer banner template', 'Settings -> Document Assets');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveFooterImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = { ...instData, footerImageUrl: '' };
    setInstData(updated);
    setUniversityInfo(updated);
    logAction('DELETE', 'Document Footer Banner', 'Removed document footer banner template', 'Settings -> Document Assets');
  };

  const handleInstSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUniversityInfo(instData);
    logAction('UPDATE', 'Institution Identity', `Updated institutional records and identity configuration for ${instData?.name || 'Institution'}`, 'Settings -> Institutional Identity');
    setIsInstSaved(true);
    setTimeout(() => setIsInstSaved(false), 2000);
  };

  const languages = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'so', label: 'Somali', native: 'Soomaali' },
    { code: 'ar', label: 'Arabic', native: 'العربية' },
    { code: 'am', label: 'Amharic', native: 'አማርኛ' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Tabs Navigation */}
      <div className="flex p-1 bg-gray-100/80 dark:bg-slate-800/80 backdrop-blur-md rounded-2xl w-full sm:w-max overflow-x-auto">
        <button
          onClick={() => setActiveTab('personal')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'personal' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
        >
          <User size={16} /> {t('personalTab')}
        </button>
        {canEditIdentityMetadata && (
          <button
            onClick={() => setActiveTab('institution')}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'institution' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
          >
            <Briefcase size={16} /> {t('institutionTab')}
          </button>
        )}
        <button
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'appearance' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
        >
          <Moon size={16} /> {t('appearanceTab')}
        </button>
        <button
          onClick={() => setActiveTab('system')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'system' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-slate-700/50'}`}
        >
          <SettingsIcon size={16} /> {t('systemTab')}
        </button>
      </div>

      {/* PERSONAL TAB */}
      {activeTab === 'personal' && (
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Profile & Identity Section */}
        <div className="flex justify-between items-center mb-8">
           <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('identityManagementTitle')}</h3>
              <p className="text-xs text-gray-500 font-medium italic">{t('identityManagementSubtitle')}</p>
           </div>
           {!canEditIdentityMetadata && (
              <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/40 rounded-full">
                 <Lock size={12} className="text-amber-600" />
                 <span className="text-[9px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">{t('identityVerifiedBadge')}</span>
              </div>
           )}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Profile Picture Section - ALLOWED FOR USER */}
          <div className="flex flex-col sm:flex-row items-center gap-8 p-6 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
            <div className="relative group cursor-pointer">
              <div className="w-28 h-28 rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl transition-transform group-hover:scale-105 duration-300">
                <img 
                  src={(formData.avatarUrl && !formData.avatarUrl.includes('picsum.photos')) ? formData.avatarUrl : getInitialsAvatar(formData.name)} 
                  alt="Profile" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <label className="absolute inset-0 flex flex-col items-center justify-center bg-indigo-600/70 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all cursor-pointer rounded-3xl text-white">
                <Camera size={26} className="mb-1" />
                <span className="text-[9px] font-black uppercase tracking-widest text-center px-1">
                  {isPhotoSaving ? t('savingPhotoLabel') : t('uploadPhotoLabel')}
                </span>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/png,image/jpeg,image/webp,image/gif" 
                  onChange={handleImageUpload} 
                  disabled={isPhotoSaving}
                />
              </label>
            </div>
            <div className={`flex-1 text-center ${isRTL ? 'sm:text-right' : 'sm:text-left'} space-y-3`}>
               <div className={`flex items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-2`}>
                  <ImageIcon size={14} className="text-indigo-500" />
                  <h4 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">{t('visualBrandingHeader')}</h4>
                  {isPhotoSaving && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                      <Loader2 size={12} className="animate-spin" /> {t('savingToDbMsg')}
                    </span>
                  )}
               </div>
               <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed max-w-sm">
                  {t('avatarUploadDesc')}
               </p>

               <div className={`flex flex-wrap items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-2 pt-1`}>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-indigo-200 dark:shadow-none cursor-pointer">
                    <Upload size={13} />
                    <span>{(formData.avatarUrl && !formData.avatarUrl.includes('picsum.photos')) ? t('changePhotoBtn') : t('uploadPhotoBtn')}</span>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/png,image/jpeg,image/webp,image/gif" 
                      onChange={handleImageUpload} 
                      disabled={isPhotoSaving}
                    />
                  </label>

                  {(formData.avatarUrl && !formData.avatarUrl.includes('picsum.photos')) && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40"
                    >
                      <Trash2 size={13} />
                      <span>{t('removePhotoBtn')}</span>
                    </button>
                  )}
               </div>

               {photoSavedToast && (
                  <div className={`flex items-center justify-center ${isRTL ? 'sm:justify-start' : 'sm:justify-start'} gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-bold animate-in fade-in duration-200`}>
                    <Check size={14} className="stroke-[3]" />
                    <span>{photoSavedToast}</span>
                  </div>
               )}
            </div>
          </div>

          {/* Identity Fields - LOCKED UNLESS ADMIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('fullLegalNameLabel')}</label>
                <div className="relative group">
                   <User className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 transition-colors ${canEditIdentityMetadata ? 'text-gray-400 group-focus-within:text-indigo-500' : 'text-slate-300'}`} size={18} />
                   <input 
                      type="text" 
                      value={formData.name}
                      readOnly={!canEditIdentityMetadata}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      placeholder={t('displayNamePlaceholder')}
                      className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 rounded-2xl border-2 outline-none transition-all text-sm font-bold ${
                        canEditIdentityMetadata 
                          ? "border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500" 
                          : "border-transparent bg-gray-50 dark:bg-slate-900/30 text-gray-500 dark:text-gray-400 cursor-not-allowed italic"
                      }`}
                   />
                </div>
             </div>
             <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('institutionalRoleLabel')}</label>
                <div className="relative">
                   <Briefcase className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-slate-300`} size={18} />
                   <input 
                      type="text" 
                      value={formData.role}
                      readOnly
                      className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 border-2 border-transparent rounded-2xl bg-gray-50 dark:bg-slate-900/30 text-gray-500 dark:text-gray-400 cursor-not-allowed outline-none text-sm font-bold italic`}
                   />
                </div>
             </div>
             <div className="md:col-span-2 space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('primaryEmailLabel')}</label>
                <div className="relative group">
                   <Mail className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 transition-colors ${canEditIdentityMetadata ? 'text-gray-400 group-focus-within:text-indigo-500' : 'text-slate-300'}`} size={18} />
                   <input 
                      type="email" 
                      value={formData.email}
                      readOnly={!canEditIdentityMetadata}
                      onChange={e => setFormData({...formData, email: e.target.value})}
                      placeholder={t('institutionalEmailPlaceholder')}
                      className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 rounded-2xl border-2 outline-none transition-all text-sm font-bold ${
                        canEditIdentityMetadata 
                          ? "border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500" 
                          : "border-transparent bg-gray-50 dark:bg-slate-900/30 text-gray-500 dark:text-gray-400 cursor-not-allowed italic"
                      }`}
                   />
                </div>
                {!canEditIdentityMetadata && (
                   <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter mt-1 px-1">
                      {t('identityLockedNotice')}
                   </p>
                )}
             </div>
          </div>

          <div className="flex justify-end pt-6 border-t dark:border-slate-700">
            <Button 
               type="submit" 
               disabled={isSaved}
               className="h-12 px-10 rounded-2xl shadow-xl shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-[10px] tracking-widest transition-all active:scale-95 flex items-center"
            >
              {isSaved ? (
                <>
                  <Check size={18} className={isRTL ? 'ml-2' : 'mr-2'} strokeWidth={3} />
                  {t('registrySynchronizedBtn')}
                </>
              ) : (
                <>
                  <Save size={18} className={isRTL ? 'ml-2' : 'mr-2'} />
                  {t('saveVisualChangesBtn')}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
      )}

      {/* APPEARANCE TAB */}
      {activeTab === 'appearance' && (
      <>
      <div className="bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-6 sm:mb-8">{t('systemAestheticsTitle')}</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 lg:gap-12">
           <div className="space-y-3 sm:space-y-4">
             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('themeModeLabel')}</label>
             <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
               <button
                 type="button"
                 onClick={() => setThemeMode('light')}
                 className={`p-3 sm:p-5 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-center gap-2 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                   theme.mode === 'light' 
                     ? 'shadow-md font-bold' 
                     : 'border-gray-100 dark:border-slate-700 text-gray-400 bg-gray-50/50 dark:bg-slate-900/50 hover:bg-gray-100 dark:hover:bg-slate-800'
                 }`}
                 style={theme.mode === 'light' ? { borderColor: theme.primaryColor, color: theme.primaryColor, backgroundColor: `${theme.primaryColor}14` } : {}}
               >
                 <Sun className="w-6 h-6 sm:w-8 sm:h-8 shrink-0 transition-transform group-hover:scale-110" />
                 <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-center truncate max-w-full">{t('dayModeLabel')}</span>
               </button>
               <button
                 type="button"
                 onClick={() => setThemeMode('dark')}
                 className={`p-3 sm:p-5 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-center gap-2 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                   theme.mode === 'dark' 
                     ? 'shadow-md font-bold' 
                     : 'border-gray-100 dark:border-slate-700 text-gray-400 bg-gray-50/50 dark:bg-slate-900/50 hover:bg-gray-100 dark:hover:bg-slate-800'
                 }`}
                 style={theme.mode === 'dark' ? { borderColor: theme.primaryColor, color: theme.primaryColor, backgroundColor: `${theme.primaryColor}14` } : {}}
               >
                 <Moon className="w-6 h-6 sm:w-8 sm:h-8 shrink-0 transition-transform group-hover:scale-110" />
                 <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-center truncate max-w-full">{t('midnightModeLabel')}</span>
               </button>
               <button
                 type="button"
                 onClick={() => setThemeMode('system')}
                 className={`p-3 sm:p-5 rounded-2xl sm:rounded-3xl border-2 flex flex-col items-center justify-center gap-2 sm:gap-3 transition-all cursor-pointer min-w-0 ${
                   theme.mode === 'system' 
                     ? 'shadow-md font-bold' 
                     : 'border-gray-100 dark:border-slate-700 text-gray-400 bg-gray-50/50 dark:bg-slate-900/50 hover:bg-gray-100 dark:hover:bg-slate-800'
                 }`}
                 style={theme.mode === 'system' ? { borderColor: theme.primaryColor, color: theme.primaryColor, backgroundColor: `${theme.primaryColor}14` } : {}}
               >
                 <Monitor className="w-6 h-6 sm:w-8 sm:h-8 shrink-0 transition-transform group-hover:scale-110" />
                 <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-center truncate max-w-full">{t('systemModeLabel')}</span>
               </button>
             </div>
           </div>

           <div className="space-y-3 sm:space-y-4">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('accentCalibrationLabel')}</label>
              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                 {COLOR_PRESETS.map((preset) => (
                   <button
                     key={preset.name}
                     type="button"
                     onClick={() => setPrimaryColor(preset.color)}
                     className="group relative h-10 sm:h-12 rounded-xl sm:rounded-2xl transition-all hover:scale-105 active:scale-95 focus:outline-none shadow-xs sm:shadow-sm cursor-pointer flex items-center justify-center"
                     style={{ backgroundColor: preset.color }}
                     title={preset.name}
                   >
                     {theme.primaryColor === preset.color && (
                       <span className="absolute inset-0 flex items-center justify-center text-white">
                         <Check className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3.5} />
                       </span>
                     )}
                   </button>
                 ))}
                 
                 {/* Custom Color Picker */}
                 <div className="relative group h-10 sm:h-12 rounded-xl sm:rounded-2xl overflow-hidden shadow-xs sm:shadow-sm hover:scale-105 active:scale-95 transition-all border border-gray-200 dark:border-slate-700 cursor-pointer" title={t('customColorTooltip')}>
                    <input
                      type="color"
                      value={theme.primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div 
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                       {!COLOR_PRESETS.find(p => p.color === theme.primaryColor) && (
                         <span className="text-white drop-shadow-md">
                           <Check className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={3.5} />
                         </span>
                       )}
                       {COLOR_PRESETS.find(p => p.color === theme.primaryColor) && (
                         <span className="text-white drop-shadow-md">
                           <SettingsIcon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2.5} />
                         </span>
                       )}
                    </div>
                 </div>
              </div>
              <p className="text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-gray-400 mt-2 flex flex-wrap items-center gap-1.5">
                <span>{t('activeAccentLabel')}</span>
                <span 
                  className="font-bold px-2 py-0.5 sm:py-1 rounded-lg text-white text-[9px] sm:text-[10px] shadow-2xs"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  {COLOR_PRESETS.find(p => p.color === theme.primaryColor)?.name || theme.primaryColor.toUpperCase()}
                </span>
              </p>
           </div>
        </div>
      </div>

      {/* Localization & Support Section */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700">
        <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight mb-8">{t('localizationSupportTitle')}</h3>
        
        <div className="space-y-10">
           {/* Language */}
           <div className="space-y-4">
             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 flex items-center gap-2"><Globe size={14} /> {t('systemLanguageLabel')}</label>
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
               {languages.map(lang => (
                 <button
                   key={lang.code}
                   onClick={() => setSystemLanguage(lang.code as any)}
                   className={`flex flex-col items-center justify-center gap-1 px-2 py-4 rounded-2xl border-2 transition-all active:scale-95 ${
                     theme.language === lang.code
                       ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 shadow-md'
                       : 'border-transparent bg-gray-50 dark:bg-slate-900 text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800'
                   }`}
                 >
                   <span className="text-xs font-black uppercase tracking-widest">{lang.label}</span>
                   <span className="text-[9px] text-gray-400 font-medium">{lang.native}</span>
                 </button>
               ))}
             </div>
           </div>

           {/* Support Grid */}
           <div className="space-y-4">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 flex items-center gap-2"><LifeBuoy size={14} /> {t('helpResourcesLabel')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <button className={`flex items-center gap-4 p-5 bg-blue-50 dark:bg-blue-900/10 rounded-3xl border border-blue-100 dark:border-blue-900/30 group hover:shadow-lg hover:border-blue-200 transition-all ${isRTL ? 'text-right' : 'text-left'}`}>
                    <div className="p-3 bg-white dark:bg-slate-800 text-blue-600 rounded-2xl shadow-sm group-hover:scale-110 transition-transform shrink-0">
                       <FileText size={20} />
                    </div>
                    <div>
                       <p className="text-xs font-black uppercase tracking-tight text-blue-900 dark:text-blue-100">{t('documentationCardTitle')}</p>
                       <p className="text-[10px] font-bold text-blue-600/70 dark:text-blue-400/70 mt-0.5">{t('documentationCardDesc')}</p>
                    </div>
                 </button>
                 
                 <button className={`flex items-center gap-4 p-5 bg-emerald-50 dark:bg-emerald-900/10 rounded-3xl border border-emerald-100 dark:border-emerald-900/30 group hover:shadow-lg hover:border-emerald-200 transition-all ${isRTL ? 'text-right' : 'text-left'}`}>
                    <div className="p-3 bg-white dark:bg-slate-800 text-emerald-600 rounded-2xl shadow-sm group-hover:scale-110 transition-transform shrink-0">
                       <MessageCircle size={20} />
                    </div>
                    <div>
                       <p className="text-xs font-black uppercase tracking-tight text-emerald-900 dark:text-emerald-100">{t('liveSupportCardTitle')}</p>
                       <p className="text-[10px] font-bold text-emerald-600/70 dark:text-emerald-400/70 mt-0.5">{t('liveSupportCardDesc')}</p>
                    </div>
                 </button>

                 <button className={`flex items-center gap-4 p-5 bg-purple-50 dark:bg-purple-900/10 rounded-3xl border border-purple-100 dark:border-purple-900/30 group hover:shadow-lg hover:border-purple-200 transition-all ${isRTL ? 'text-right' : 'text-left'}`}>
                    <div className="p-3 bg-white dark:bg-slate-800 text-purple-600 rounded-2xl shadow-sm group-hover:scale-110 transition-transform shrink-0">
                       <HelpCircle size={20} />
                    </div>
                    <div>
                       <p className="text-xs font-black uppercase tracking-tight text-purple-900 dark:text-purple-100">{t('ticketCenterCardTitle')}</p>
                       <p className="text-[10px] font-bold text-purple-600/70 dark:text-purple-400/70 mt-0.5">{t('ticketCenterCardDesc')}</p>
                    </div>
                 </button>

                 <button className={`flex items-center gap-4 p-5 bg-amber-50 dark:bg-amber-900/10 rounded-3xl border border-amber-100 dark:border-amber-900/30 group hover:shadow-lg hover:border-amber-200 transition-all ${isRTL ? 'text-right' : 'text-left'}`}>
                    <div className="p-3 bg-white dark:bg-slate-800 text-amber-600 rounded-2xl shadow-sm group-hover:scale-110 transition-transform shrink-0">
                       <Lock size={20} />
                    </div>
                    <div>
                       <p className="text-xs font-black uppercase tracking-tight text-amber-900 dark:text-amber-100">{t('securityAuditCardTitle')}</p>
                       <p className="text-[10px] font-bold text-amber-600/70 dark:text-amber-400/70 mt-0.5">{t('securityAuditCardDesc')}</p>
                    </div>
                 </button>
              </div>
           </div>
        </div>
      </div>
      </>
      )}

      {/* SYSTEM TAB */}
      {activeTab === 'system' && (
      <div className={`bg-white dark:bg-slate-800 p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700 transition-opacity animate-in fade-in slide-in-from-bottom-4 duration-300 ${!hasPower('MANAGEMENT') ? 'opacity-40' : ''}`}>
        {/* Advanced System Prefs (Read Only for non-mgmt) */}
        <div className="flex justify-between items-center mb-6">
           <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('systemPreferencesTitle')}</h3>
              <p className="text-xs text-gray-500 font-medium italic">{t('systemPreferencesSubtitle')}</p>
           </div>
           {!hasPower('MANAGEMENT') && <Lock size={16} className="text-gray-400" />}
        </div>
        
        <div className="space-y-3 sm:space-y-4">
            {/* Real Interactive Toggle */}
            <div 
              className={`p-3.5 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer select-none group flex items-center justify-between gap-3 sm:gap-4 ${
                isLandingPageEnabled 
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-500/70 shadow-xs' 
                  : 'bg-gray-50 dark:bg-slate-900/50 border-gray-200/80 dark:border-slate-700/80 hover:border-gray-300 dark:hover:border-slate-600'
              }`}
              onClick={handleToggleLanding}
            >
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                   <div 
                     className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-all ${
                       isLandingPageEnabled 
                         ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25 scale-105' 
                         : 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-slate-500'
                     }`}
                   >
                     <Globe className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                   </div>
                   <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                         <span className="text-xs sm:text-sm font-black text-gray-900 dark:text-white tracking-tight truncate">
                            {t('enableLandingPageLabel')}
                         </span>
                         {showToggleToast && (
                           <span className="text-[9px] font-black uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-1.5 sm:px-2 py-0.5 rounded-full animate-in fade-in duration-300 flex items-center gap-1 shrink-0">
                             <Check size={9} strokeWidth={3} /> {t('updatedToast')}
                           </span>
                         )}
                      </div>
                      <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium leading-relaxed mt-0.5 line-clamp-1 sm:line-clamp-none">
                         {t('landingPageToggleDesc')}
                      </span>
                   </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                   <span 
                     className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border transition-all ${
                       isLandingPageEnabled
                         ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-bold'
                         : 'bg-gray-200/60 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border-gray-300/60 dark:border-slate-700'
                     }`}
                   >
                     {isLandingPageEnabled ? 'ON' : 'OFF'}
                     <span className="hidden sm:inline"> {isLandingPageEnabled ? '/ Shaqaynaya' : '/ Damsan'}</span>
                   </span>

                   {/* Modern Tactile Switch Pill */}
                   <div 
                     className={`w-12 h-7 sm:w-14 sm:h-8 rounded-full p-1 transition-all duration-300 flex items-center shadow-inner relative ${
                       isLandingPageEnabled 
                         ? 'bg-emerald-500 shadow-emerald-500/30' 
                         : 'bg-gray-300 dark:bg-slate-700'
                     }`}
                   >
                     <div 
                       className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white shadow-md transform transition-all duration-300 ease-out flex items-center justify-center ${
                         isLandingPageEnabled 
                           ? (isRTL ? '-translate-x-5 sm:-translate-x-6' : 'translate-x-5 sm:translate-x-6') 
                           : 'translate-x-0'
                       }`}
                     >
                       {isLandingPageEnabled ? (
                         <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" strokeWidth={3.5} />
                       ) : (
                         <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400" strokeWidth={3} />
                       )}
                     </div>
                   </div>
                </div>
            </div>

            <div className="space-y-3 pointer-events-none opacity-60">
              <div className="flex items-center justify-between p-3.5 sm:p-4 bg-gray-50 dark:bg-slate-900/50 rounded-2xl border border-gray-200/60 dark:border-slate-800/80 gap-3">
                  <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                     <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                       <Database className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                     </div>
                     <div className="flex flex-col min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200 truncate">{t('continuousBackupsLabel')}</span>
                        <span className="text-[9px] sm:text-[10px] font-semibold text-gray-400 line-clamp-1 sm:line-clamp-none">{t('continuousBackupsDesc')}</span>
                     </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                     <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-500/20">Auto</span>
                     <div className="w-10 h-6 sm:w-12 sm:h-7 bg-emerald-500 rounded-full p-1 flex items-center">
                       <div className={`w-4 h-4 sm:w-5 sm:h-5 bg-white rounded-full shadow ${isRTL ? '-translate-x-4 sm:-translate-x-5' : 'translate-x-4 sm:translate-x-5'} flex items-center justify-center`}>
                         <Check size={10} strokeWidth={3} className="text-emerald-600" />
                       </div>
                     </div>
                  </div>
              </div>
              <div className="flex items-center justify-between p-3.5 sm:p-4 bg-gray-50 dark:bg-slate-900/50 rounded-2xl border border-gray-200/60 dark:border-slate-800/80 gap-3">
                  <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                     <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gray-200 dark:bg-slate-800 text-gray-400 flex items-center justify-center shrink-0">
                       <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                     </div>
                     <div className="flex flex-col min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200 truncate">{t('pushAlertsLabel')}</span>
                        <span className="text-[9px] sm:text-[10px] font-semibold text-gray-400 line-clamp-1 sm:line-clamp-none">{t('pushAlertsDesc')}</span>
                     </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                     <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-gray-400 bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-gray-200 dark:border-slate-700">Muted</span>
                     <div className="w-10 h-6 sm:w-12 sm:h-7 bg-gray-300 dark:bg-slate-700 rounded-full p-1 flex items-center">
                       <div className="w-4 h-4 sm:w-5 sm:h-5 bg-white rounded-full shadow translate-x-0 flex items-center justify-center">
                         <X size={10} strokeWidth={3} className="text-gray-400" />
                       </div>
                     </div>
                  </div>
              </div>
            </div>
        </div>

      </div>
      )}

      {/* INSTITUTION TAB */}
      {activeTab === 'institution' && canEditIdentityMetadata && (
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex justify-between items-center mb-8">
           <div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('institutionDetailsTitle')}</h3>
              <p className="text-xs text-gray-500 font-medium italic">{t('institutionDetailsSubtitle')}</p>
           </div>
        </div>
        
        <form onSubmit={handleInstSubmit} className="space-y-8">
          <div className="flex flex-col sm:flex-row items-center gap-8 p-6 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700">
            <div className="relative group cursor-pointer">
              <div className="w-28 h-28 rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl bg-gradient-to-br from-indigo-50 dark:from-slate-800 to-indigo-100 dark:to-slate-700 flex items-center justify-center transition-transform group-hover:scale-105 duration-300">
                {instData?.logoUrl ? (
                  <img src={instData.logoUrl} alt="Logo" className="w-full h-full object-contain bg-white dark:bg-slate-900" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md">
                    <HeartPulse size={36} className="text-white" />
                  </div>
                )}
              </div>
              <label className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl cursor-pointer">
                <Camera size={20} className="mb-1" />
                <span className="text-[9px] font-black uppercase tracking-widest">{t('updateLogoLabel')}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleInstImageUpload} />
              </label>
            </div>
            <div>
              <h4 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight">{t('institutionLogoHeader')}</h4>
              <p className="text-[10px] text-gray-500 font-bold mt-1 max-w-sm">{t('institutionLogoDesc')}</p>
              {instData?.logoUrl && (
                <div className="flex items-center gap-2 mt-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                    <Upload size={13} />
                    <span>{t('changeBtn')}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleInstImageUpload} />
                  </label>
                  <button
                    type="button"
                    onClick={handleRemoveInstLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40 shadow-xs"
                  >
                    <Trash2 size={13} />
                    <span>{t('removeBtn')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('institutionNameLabel')}</label>
              <input type="text" value={instData?.name || ''} onChange={e => setInstData({...instData, name: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder={t('institutionNamePlaceholder')} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Magaca Xarunta Caafimaadka (Somali Name)</label>
              <input type="text" value={instData?.nameSo || ''} onChange={e => setInstData({...instData, nameSo: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder="Tusaale: Xarunta Caafimaadka Medi-Bridge" />
            </div>
            <div className="space-y-2" dir="rtl">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">اسم المركز الطبي بالعربية (Arabic Name)</label>
              <input type="text" value={instData?.nameAr || ''} onChange={e => setInstData({...instData, nameAr: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20 text-right font-arabic" placeholder="مثال: مركز ميدي-بريدج للرعاية الطبية" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('contactEmailLabel')}</label>
              <input type="email" value={instData?.email || ''} onChange={e => setInstData({...instData, email: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder="clinical@medibridge.health" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('phoneNumberLabel')}</label>
              <input type="text" value={instData?.phone || ''} onChange={e => setInstData({...instData, phone: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder="+252 63 400 0000" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('websiteUrlLabel')}</label>
              <input type="text" value={instData?.website || ''} onChange={e => setInstData({...instData, website: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder="www.medibridge.health" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('physicalAddressLabel')}</label>
              <input type="text" value={instData?.address || ''} onChange={e => setInstData({...instData, address: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder={t('physicalAddressPlaceholder')} />
            </div>

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100 dark:border-slate-700">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('docHeaderImageLabel')}</label>
                </div>
                <div className="relative group border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-2xl h-36 flex items-center justify-center overflow-hidden bg-gray-50 dark:bg-slate-900 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                  {instData?.headerImageUrl ? (
                    <img src={instData.headerImageUrl} alt="Header" className="w-full h-full object-contain p-2" />
                  ) : (
                    <>
                      <div className="text-center">
                        <ImageIcon size={24} className="mx-auto text-gray-400 mb-2" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('uploadHeaderPrompt')}</span>
                      </div>
                      <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleHeaderImageUpload} />
                    </>
                  )}
                </div>
                {instData?.headerImageUrl && (
                  <div className="flex items-center justify-start gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                      <Upload size={13} />
                      <span>{t('changeBtn')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleHeaderImageUpload} />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveHeaderImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40"
                    >
                      <Trash2 size={13} />
                      <span>{t('removeBtn')}</span>
                    </button>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('headerTextFallbackLabel')}</label>
                  <input type="text" value={instData?.headerText || ''} onChange={e => setInstData({...instData, headerText: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder={t('headerTextFallbackPlaceholder')} />
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('docFooterImageLabel')}</label>
                </div>
                <div className="relative group border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-2xl h-36 flex items-center justify-center overflow-hidden bg-gray-50 dark:bg-slate-900 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                  {instData?.footerImageUrl ? (
                    <img src={instData.footerImageUrl} alt="Footer" className="w-full h-full object-contain p-2" />
                  ) : (
                    <>
                      <div className="text-center">
                        <ImageIcon size={24} className="mx-auto text-gray-400 mb-2" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{t('uploadFooterPrompt')}</span>
                      </div>
                      <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleFooterImageUpload} />
                    </>
                  )}
                </div>
                {instData?.footerImageUrl && (
                  <div className="flex items-center justify-start gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                      <Upload size={13} />
                      <span>{t('changeBtn')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleFooterImageUpload} />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveFooterImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40"
                    >
                      <Trash2 size={13} />
                      <span>{t('removeBtn')}</span>
                    </button>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">{t('footerTextFallbackLabel')}</label>
                  <input type="text" value={instData?.footerText || ''} onChange={e => setInstData({...instData, footerText: e.target.value})} className="w-full bg-gray-50 dark:bg-slate-900 border-none rounded-xl px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500/20" placeholder={t('footerTextFallbackPlaceholder')} />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 dark:border-slate-700 flex justify-end">
            <Button type="submit" variant="primary" className="gap-2">
              {isInstSaved ? <Check size={16} /> : <Save size={16} />}
              {isInstSaved ? t('savedBtn') : t('saveDetailsBtn')}
            </Button>
          </div>
        </form>
      </div>
      )}
    </div>
  );
};
