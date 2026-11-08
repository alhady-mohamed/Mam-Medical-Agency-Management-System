import React, { useState, useEffect } from 'react';
import { useData } from '../services/dataService';
import { COLOR_PRESETS, getInitialsAvatar } from '../constants';
import { Moon, Sun, Monitor, Check, Camera, User, Mail, Briefcase, Save, Lock, Image as ImageIcon, Globe, LifeBuoy, MessageCircle, FileText, HelpCircle, Settings as SettingsIcon, Upload, Trash2, Loader2, HeartPulse, X, Database, Bell, ShieldCheck, Building2, Copy, CheckCircle2, Phone, MapPin, Sparkles, ExternalLink, Eye, Shield } from 'lucide-react';
import { Button } from '../components/ui';
import { getUniversityDisplayName } from '../types';

export const Settings = () => {
  const { 
    theme, setThemeMode, setPrimaryColor, setSystemLanguage, 
    userProfile, updateUserProfile, hasPower, 
    isLandingPageEnabled, setLandingPageEnabled, 
    universityInfo, setUniversityInfo, logAction, t,
    currentUser 
  } = useData();

  const isRTL = theme?.language === 'ar';

  const [activeTab, setActiveTab] = useState<'personal' | 'appearance' | 'system' | 'institution'>('personal');
  const [showToggleToast, setShowToggleToast] = useState(false);
  const [formData, setFormData] = useState(() => ({
    ...userProfile,
    name: userProfile?.name?.replace(/\s*\([^)]*\)\s*$/, '') || userProfile?.name || ''
  }));
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [instData, setInstData] = useState(universityInfo);
  const [isInstSaved, setIsInstSaved] = useState(false);
  const [isPhotoSaving, setIsPhotoSaving] = useState(false);
  const [photoSavedToast, setPhotoSavedToast] = useState<string | null>(null);

  // Security Check: Only Administrators (MANAGEMENT power) can change registry identity (Name/Email)
  const canEditIdentityMetadata = hasPower('MANAGEMENT');

  useEffect(() => {
    const cleanName = userProfile?.name?.replace(/\s*\([^)]*\)\s*$/, '') || userProfile?.name || '';
    setFormData({
      ...userProfile,
      name: cleanName
    });
  }, [userProfile]);

  useEffect(() => {
    if (universityInfo) {
      setInstData({
        ...universityInfo,
        name: universityInfo.name || universityInfo.nameEn || 'Medi-Bridge Enterprise Hospital',
        nameEn: universityInfo.nameEn || universityInfo.name || 'Medi-Bridge Enterprise Hospital',
        nameSo: universityInfo.nameSo || 'Xarunta Caafimaadka Medi-Bridge',
        nameAr: universityInfo.nameAr || 'مركز ميدي-بريدج للرعاية الطبية'
      });
    }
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
    const finalData = {
      ...instData,
      name: instData?.name?.trim() || instData?.nameEn?.trim() || 'Medi-Bridge Enterprise Hospital',
      nameEn: instData?.nameEn?.trim() || instData?.name?.trim() || 'Medi-Bridge Enterprise Hospital',
      nameSo: instData?.nameSo?.trim() || 'Xarunta Caafimaadka Medi-Bridge',
      nameAr: instData?.nameAr?.trim() || 'مركز ميدي-بريدج للرعاية الطبية'
    };
    setInstData(finalData);
    setUniversityInfo(finalData);
    logAction('UPDATE', 'Institution Identity', `Updated institutional records and identity configuration for ${finalData?.name || 'Institution'}`, 'Settings -> Institutional Identity');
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
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Tabs Navigation */}
      <div className="flex flex-nowrap items-center gap-1.5 p-1.5 bg-white dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm w-full overflow-x-auto custom-scrollbar">
        <button
          onClick={() => setActiveTab('personal')}
          className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 ${activeTab === 'personal' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}
        >
          <User size={16} className="shrink-0" /> <span>{t('personalTab')}</span>
        </button>
        {canEditIdentityMetadata && (
          <button
            onClick={() => setActiveTab('institution')}
            className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 ${activeTab === 'institution' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}
          >
            <Building2 size={16} className="shrink-0" /> <span>{theme?.language === 'so' ? 'Xarunta Caafimaadka' : t('institutionTab')}</span>
          </button>
        )}
        <button
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 ${activeTab === 'appearance' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}
        >
          <Moon size={16} className="shrink-0" /> <span>{t('appearanceTab')}</span>
        </button>
        <button
          onClick={() => setActiveTab('system')}
          className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 flex-1 ${activeTab === 'system' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-700/50'}`}
        >
          <SettingsIcon size={16} className="shrink-0" /> <span>{t('systemTab')}</span>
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

          {/* Identity & Personnel Metadata Fields */}
          <div className="space-y-6">
            {/* Header info badge */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-700/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black shrink-0">
                  <User size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                    {theme?.language === 'so' ? 'Magaca & Aqoonsiga Rasmiga ah' : theme?.language === 'ar' ? 'الاسم وبيانات الهوية الرسمية' : 'Legal Name & Official Identity'}
                  </h4>
                  <p className="text-[10px] text-gray-400 font-medium">
                    {theme?.language === 'so' ? 'Xogta magacaaga oo nidaamsan si loogu isticmaalo warbixinada iyo saxeexyada' : 'Clean identity credentials synced across medical records, consults & stamps'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
                <ShieldCheck size={12} />
                <span>Verified Personnel</span>
              </span>
            </div>

            {/* Grid of clean, professional fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Full Legal Name */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{theme?.language === 'so' ? 'Magaca Buuxa (Full Legal Name)' : t('fullLegalNameLabel')}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-md">
                    {theme?.language === 'so' ? 'Muuqda' : 'Public Profile'}
                  </span>
                </div>
                <div className="relative group">
                  <User className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 transition-colors ${canEditIdentityMetadata ? 'text-gray-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400' : 'text-slate-400'}`} size={18} />
                  <input 
                    type="text" 
                    value={formData.name || ''}
                    readOnly={!canEditIdentityMetadata}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t('displayNamePlaceholder')}
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 rounded-2xl border-2 outline-none transition-all text-sm font-bold shadow-xs ${
                      canEditIdentityMetadata 
                        ? "border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400" 
                        : "border-gray-200/70 dark:border-slate-700/60 bg-gray-50/80 dark:bg-slate-900/40 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                    }`}
                  />
                </div>
                <p className="text-[11px] text-gray-400 px-1 leading-normal">
                  {theme?.language === 'so' 
                    ? 'Magaca sharciga ah ee loogu qoro warbixinaha caafimaadka iyo warqadaha daawada (E-Rx).'
                    : 'Official legal name printed on clinical dossiers, consult notes, and medical prescriptions.'}
                </p>
              </div>

              {/* System Username Handle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Username-ka Nidaamka' : 'System Account Handle'}
                  </label>
                  <span className="text-[10px] font-mono text-gray-400">Unique ID</span>
                </div>
                <div className="relative group flex items-center">
                  <span className={`absolute ${isRTL ? 'right-4' : 'left-4'} text-gray-400 font-mono text-sm font-bold`}>@</span>
                  <input 
                    type="text" 
                    value={currentUser?.username || 'admin'}
                    readOnly
                    className={`w-full ${isRTL ? 'pr-10 pl-24' : 'pl-10 pr-24'} py-3.5 rounded-2xl border-2 border-gray-200/70 dark:border-slate-700/60 bg-gray-50/80 dark:bg-slate-900/40 text-gray-700 dark:text-gray-300 font-mono font-bold text-sm outline-none cursor-not-allowed shadow-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(currentUser?.username || 'admin');
                      setCopiedField('username');
                      setTimeout(() => setCopiedField(null), 2000);
                    }}
                    className={`absolute ${isRTL ? 'left-2.5' : 'right-2.5'} px-2.5 py-1 text-xs font-bold text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400 hover:bg-gray-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center gap-1 cursor-pointer`}
                    title="Copy username"
                  >
                    {copiedField === 'username' ? (
                      <span className="text-emerald-500 font-bold text-[10px]">Copied!</span>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[10px]">Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 px-1 leading-normal">
                  {theme?.language === 'so' ? 'Aqoonsiga gaarka ah ee lagugu garanayo gudaha nidaamka.' : 'Immutable system handle used for internal audit logging and RBAC lookup.'}
                </p>
              </div>

              {/* Institutional Role & Authority */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Doorka Xarunta Caafimaadka' : t('institutionalRoleLabel')}
                  </label>
                  <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-md border border-purple-200/50 dark:border-purple-800/40">
                    Tier 1 Clearance
                  </span>
                </div>
                <div className="relative">
                  <Briefcase className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-purple-500`} size={18} />
                  <input 
                    type="text" 
                    value={formData.role || 'Super Admin'}
                    readOnly
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 border-2 border-purple-100 dark:border-purple-900/40 rounded-2xl bg-purple-50/30 dark:bg-purple-950/20 text-purple-900 dark:text-purple-200 font-bold text-sm outline-none cursor-not-allowed shadow-xs`}
                  />
                </div>
                <p className="text-[11px] text-gray-400 px-1 leading-normal">
                  {theme?.language === 'so' ? 'Awoodaha iyo rukhsadaha aad ku leedahay maamulka Medi-Bridge.' : 'Governs your administrative jurisdictions, clinical privileges, and module access.'}
                </p>
              </div>

              {/* Medical Department / Center Affiliation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Waaxda / Xarunta Caafimaadka' : 'Medical Department / Center'}
                  </label>
                  <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-md">
                    Central
                  </span>
                </div>
                <div className="relative">
                  <Building2 className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-blue-500`} size={18} />
                  <input 
                    type="text" 
                    value={getUniversityDisplayName(universityInfo, theme?.language)}
                    readOnly
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 border-2 border-blue-100 dark:border-blue-900/40 rounded-2xl bg-blue-50/30 dark:bg-blue-950/20 text-blue-900 dark:text-blue-200 font-bold text-sm outline-none cursor-not-allowed shadow-xs truncate`}
                  />
                </div>
                <p className="text-[11px] text-gray-400 px-1 leading-normal">
                  {theme?.language === 'so' ? 'Xarunta guud ee loo xilsaaray bukaanada iyo ballamaha.' : 'Parent healthcare facility supervising regional and international referrals.'}
                </p>
              </div>

              {/* Primary Email Address */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{theme?.language === 'so' ? 'Email-ka Rasmiga ah (Primary Email Address)' : t('primaryEmailLabel')}</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <CheckCircle2 size={11} />
                    <span>Deliverable & Active</span>
                  </span>
                </div>
                <div className="relative group">
                  <Mail className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 transition-colors ${canEditIdentityMetadata ? 'text-gray-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400' : 'text-slate-400'}`} size={18} />
                  <input 
                    type="email" 
                    value={formData.email || ''}
                    readOnly={!canEditIdentityMetadata}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder={t('institutionalEmailPlaceholder')}
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3.5 rounded-2xl border-2 outline-none transition-all text-sm font-bold shadow-xs ${
                      canEditIdentityMetadata 
                        ? "border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400" 
                        : "border-gray-200/70 dark:border-slate-700/60 bg-gray-50/80 dark:bg-slate-900/40 text-gray-700 dark:text-gray-300 cursor-not-allowed"
                    }`}
                  />
                </div>
                {!canEditIdentityMetadata ? (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-1 px-1 flex items-center gap-1.5">
                    <Lock size={12} className="shrink-0" />
                    <span>{t('identityLockedNotice')}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-gray-400 px-1 leading-normal">
                    {theme?.language === 'so' 
                      ? 'Email-kan waxaa loo isticmaalaa ogeysiisyada nidaamka, xaqiijinta laba-tallaabo ah (2FA), iyo la-socodka bukaanada.' 
                      : 'Used for critical system notifications, multi-factor authentication, and patient referral dispatches.'}
                  </p>
                )}
              </div>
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

      {/* INSTITUTION TAB (Medical Center / Xarunta Caafimaadka) */}
      {activeTab === 'institution' && canEditIdentityMetadata && (
      <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-slate-700 animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-8">
        
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100 dark:border-slate-700">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-black shadow-lg shadow-indigo-500/25 shrink-0">
              <Building2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">
                  {theme?.language === 'so' ? 'Faahfaahinta Xarunta Caafimaadka' : t('institutionDetailsTitle')}
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
                  <ShieldCheck size={12} />
                  <span>Verified Medical Facility</span>
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                {theme?.language === 'so' 
                  ? 'Habee astaanta rasmiga ah, xogta xarunta, iyo madaxa & gunta waraaqaha bukaanada ee Medi-Bridge Enterprise.' 
                  : t('institutionDetailsSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400 flex items-center gap-1.5 bg-gray-50 dark:bg-slate-900/60 px-3 py-1.5 rounded-xl border border-gray-200/50 dark:border-slate-700/50">
              <Shield size={13} className="text-indigo-500" />
              <span>HIPAA & PHI Standard</span>
            </span>
          </div>
        </div>

        <form onSubmit={handleInstSubmit} className="space-y-8">

          {/* Section 1: Logo & Brand Identity Card */}
          <div className="bg-slate-50/80 dark:bg-slate-900/50 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartPulse size={18} className="text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                  {theme?.language === 'so' ? 'Astaanta Rasmiga ah ee Xarunta (Center Logo)' : t('institutionLogoHeader')}
                </h4>
              </div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest hidden sm:inline">
                Recommended: 512×512px (PNG / SVG)
              </span>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-6 pt-2">
              {/* Logo Box */}
              <div className="relative group shrink-0">
                <div className="w-28 h-28 rounded-3xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl bg-gradient-to-br from-indigo-50 dark:from-slate-800 to-indigo-100 dark:to-slate-700 flex items-center justify-center transition-all group-hover:scale-105 duration-300">
                  {instData?.logoUrl ? (
                    <img src={instData.logoUrl} alt="Logo" className="w-full h-full object-contain p-2 bg-white dark:bg-slate-900" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
                      <HeartPulse size={36} className="text-white" />
                    </div>
                  )}
                </div>
                <label className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl cursor-pointer">
                  <Camera size={22} className="mb-1" />
                  <span className="text-[9px] font-black uppercase tracking-widest">{t('updateLogoLabel')}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleInstImageUpload} />
                </label>
              </div>

              {/* Logo Details & Controls */}
              <div className="flex-1 space-y-3 text-center md:text-left w-full">
                <div>
                  <h5 className="text-sm font-black text-gray-900 dark:text-white">
                    {getUniversityDisplayName(instData, theme?.language)}
                  </h5>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                    {theme?.language === 'so' 
                      ? 'Astaantani waxay si toos ah uga muuqanaysaa madaxa warqadaha daawada (E-Prescriptions), natiijooyinka baaritaanada shaybaarka, iyo warbixinada gudbinta bukaanka.' 
                      : t('institutionLogoDesc')}
                  </p>
                </div>

                <div className="flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95">
                    <Upload size={14} />
                    <span>{instData?.logoUrl ? (theme?.language === 'so' ? 'Bedel Astaanta' : t('changeBtn')) : (theme?.language === 'so' ? 'Soo Gali Astaan' : t('updateLogoLabel'))}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleInstImageUpload} />
                  </label>
                  {instData?.logoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveInstLogo}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40 shadow-xs active:scale-95 cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{theme?.language === 'so' ? 'Ka Saar Astaanta' : t('removeBtn')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Mini Preview Chip */}
              <div className="hidden lg:flex flex-col justify-center p-3.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-gray-200/60 dark:border-slate-700/60 min-w-[220px] shadow-xs">
                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <Eye size={11} className="text-indigo-500" />
                  <span>Dossier Stamp Preview</span>
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center shrink-0">
                    {instData?.logoUrl ? (
                      <img src={instData.logoUrl} alt="Seal" className="w-6 h-6 object-contain" />
                    ) : (
                      <HeartPulse size={16} className="text-indigo-600 dark:text-indigo-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-gray-900 dark:text-white truncate">
                      {getUniversityDisplayName(instData, theme?.language)}
                    </p>
                    <p className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 font-bold truncate">
                      ✓ Reg: MBH-REF-2026
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Multilingual Facility Naming */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Globe size={18} className="text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                  {theme?.language === 'so' ? 'Magacyada Rasmiga ah ee Luuqadaha (Multilingual Naming)' : 'Multilingual Facility Identifiers'}
                </h4>
              </div>
              <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-0.5 rounded-md">
                International Standard
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* PRIMARY CARD: Active Language First */}
              {theme?.language === 'so' ? (
                /* Somali (Active) */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border-2 border-emerald-500/40 dark:border-emerald-500/30 shadow-xs relative">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-[13px] font-black text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Magaca Soomaaliga ah</span>
                      <span className="text-emerald-500">*</span>
                    </label>
                    <span className="text-[11px] sm:text-xs font-black px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-700/70 flex items-center gap-1.5 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>SO • Luuqadda Hadda (Active)</span>
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400`} size={16} />
                    <input 
                      type="text" 
                      value={instData?.nameSo || ''} 
                      onChange={e => setInstData({...instData, nameSo: e.target.value})} 
                      className={`w-full ${isRTL ? 'pr-10 pl-3' : 'pl-10 pr-3'} py-3 bg-emerald-50/20 dark:bg-slate-800/70 border border-emerald-300 dark:border-emerald-800/50 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-600 dark:focus:border-emerald-400 outline-none transition-all`} 
                      placeholder="Tusaale: Xarunta Caafimaadka Medi-Bridge" 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    Magaca rasmiga ah ee ka muuqanaya dhinaca sare (Sidebar) iyo waraaqaha dalka gudihiisa.
                  </p>
                </div>
              ) : theme?.language === 'ar' ? (
                /* Arabic (Active) */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border-2 border-amber-500/40 dark:border-amber-500/30 shadow-xs relative" dir="rtl">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-[13px] font-black text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                      <span>الاسم باللغة العربية</span>
                      <span className="text-amber-500">*</span>
                    </label>
                    <span className="text-[11px] sm:text-xs font-black px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70 flex items-center gap-1.5 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                      <span>AR • اللغة الحالية (Active)</span>
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className="absolute right-3.5 top-1/2 -translate-y-1/2 text-amber-500" size={16} />
                    <input 
                      type="text" 
                      value={instData?.nameAr || ''} 
                      onChange={e => setInstData({...instData, nameAr: e.target.value})} 
                      className="w-full pr-10 pl-3 py-3 bg-amber-50/20 dark:bg-slate-800/70 border border-amber-300 dark:border-amber-800/50 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-amber-500/10 focus:border-amber-600 dark:focus:border-amber-400 outline-none transition-all text-right font-arabic" 
                      placeholder="مثال: مجمع ميدي-بريدج للرعاية الطبية" 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight text-right">
                    الاسم الرسمي الذي يظهر في الشريط الجانبي (Sidebar) وتقارير الإحالة العربية.
                  </p>
                </div>
              ) : (
                /* English (Active) */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border-2 border-blue-500/40 dark:border-blue-500/30 shadow-xs relative">
                  <div className="flex items-center justify-between">
                    <label className="text-xs sm:text-[13px] font-black text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-1.5">
                      <span>International / English Name</span>
                      <span className="text-blue-500">*</span>
                    </label>
                    <span className="text-[11px] sm:text-xs font-black px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-300/80 dark:border-blue-700/70 flex items-center gap-1.5 shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                      <span>EN • Active Language</span>
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-blue-500`} size={16} />
                    <input 
                      type="text" 
                      value={instData?.name || instData?.nameEn || ''} 
                      onChange={e => setInstData({...instData, name: e.target.value, nameEn: e.target.value})} 
                      className={`w-full ${isRTL ? 'pr-10 pl-3' : 'pl-10 pr-3'} py-3 bg-blue-50/20 dark:bg-slate-800/70 border border-blue-300 dark:border-blue-800/50 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-600 dark:focus:border-blue-400 outline-none transition-all`} 
                      placeholder={t('institutionNamePlaceholder')} 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    Official center name synchronized with sidebar and global referral dossiers.
                  </p>
                </div>
              )}

              {/* SECOND CARD: English (if not active) or Somali */}
              {theme?.language !== 'en' ? (
                /* English */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                      <span>{theme?.language === 'so' ? 'Magaca Caalamiga ah' : 'International Name'}</span>
                    </label>
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/50">
                      EN
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-gray-400`} size={16} />
                    <input 
                      type="text" 
                      value={instData?.name || instData?.nameEn || ''} 
                      onChange={e => setInstData({...instData, name: e.target.value, nameEn: e.target.value})} 
                      className={`w-full ${isRTL ? 'pr-10 pl-3' : 'pl-10 pr-3'} py-3 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                      placeholder={t('institutionNamePlaceholder')} 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    {theme?.language === 'so' ? 'Waraaqaha gudbinta caalamiga ah (Turkey, India, Kenya).' : 'Global dossiers and international hospital referral packets.'}
                  </p>
                </div>
              ) : (
                /* Somali */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Somali Legal Name</span>
                    </label>
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
                      SO
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className={`absolute ${isRTL ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-gray-400`} size={16} />
                    <input 
                      type="text" 
                      value={instData?.nameSo || ''} 
                      onChange={e => setInstData({...instData, nameSo: e.target.value})} 
                      className={`w-full ${isRTL ? 'pr-10 pl-3' : 'pl-10 pr-3'} py-3 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                      placeholder="Tusaale: Xarunta Caafimaadka Medi-Bridge" 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    Regional referrals and domestic Somali diagnostic summary notes.
                  </p>
                </div>
              )}

              {/* THIRD CARD: Arabic (if not active) or Somali */}
              {theme?.language !== 'ar' ? (
                /* Arabic */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-700/80 shadow-xs" dir="rtl">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                      <span>{theme?.language === 'so' ? 'Magaca Carabiga ah' : 'Arabic Name'}</span>
                    </label>
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/50">
                      AR
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                      type="text" 
                      value={instData?.nameAr || ''} 
                      onChange={e => setInstData({...instData, nameAr: e.target.value})} 
                      className="w-full pr-10 pl-3 py-3 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all text-right font-arabic" 
                      placeholder="مثال: مجمع ميدي-بريدج للرعاية الطبية" 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight text-right">
                    {theme?.language === 'so' ? 'Waraaqaha loo diro cisbitaalada wadamada Carabta (UAE, Egypt).' : 'Consultations and medical reports for Arab hospital networks.'}
                  </p>
                </div>
              ) : (
                /* Somali */
                <div className="space-y-2 p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                      <span>الاسم باللغة الصومالية</span>
                    </label>
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50">
                      SO
                    </span>
                  </div>
                  <div className="relative">
                    <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                      type="text" 
                      value={instData?.nameSo || ''} 
                      onChange={e => setInstData({...instData, nameSo: e.target.value})} 
                      className="w-full pl-10 pr-3 py-3 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all" 
                      placeholder="Tusaale: Xarunta Caafimaadka Medi-Bridge" 
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    الإحالات والتقارير الطبية الإقليمية باللغة الصومالية.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Contact & Facility Headquarters */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <MapPin size={18} className="text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                  {theme?.language === 'so' ? 'Xiriirka & Xarunta Guud ee Cisbitaalka' : 'Clinical Contact & Facility Headquarters'}
                </h4>
              </div>
              <span className="text-[10px] font-mono text-gray-400">
                Official Directory
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 rounded-3xl bg-white dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-700/80 shadow-xs">
              {/* Clinical Email */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Email-ka Caafimaadka' : t('contactEmailLabel')}
                  </label>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                    Primary Inbox
                  </span>
                </div>
                <div className="relative group">
                  <Mail className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors`} size={17} />
                  <input 
                    type="email" 
                    value={instData?.email || ''} 
                    onChange={e => setInstData({...instData, email: e.target.value})} 
                    className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-3.5 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                    placeholder="clinical@medibridge.health" 
                  />
                </div>
                <p className="text-[10px] text-gray-400 px-1">
                  {theme?.language === 'so' ? 'Email-ka rasmiga ah ee loogu soo diro xogta bukaanada iyo jawaabaha baaritaanada.' : 'Receives official referrals, laboratory feeds, and physician consultation notes.'}
                </p>
              </div>

              {/* Triage Phone */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Telefoonka Triage-ka & Degdegga' : t('phoneNumberLabel')}
                  </label>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                    24/7 Desk
                  </span>
                </div>
                <div className="relative group">
                  <Phone className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors`} size={17} />
                  <input 
                    type="text" 
                    value={instData?.phone || ''} 
                    onChange={e => setInstData({...instData, phone: e.target.value})} 
                    className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-3.5 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                    placeholder="+252 61 500 8899" 
                  />
                </div>
                <p className="text-[10px] text-gray-400 px-1">
                  {theme?.language === 'so' ? 'Khadka tooska ah ee shaqaalaha triage-ka iyo xaaladaha degdegga ah.' : 'Emergency escalation desk and international patient transport coordinator hotline.'}
                </p>
              </div>

              {/* Official Website */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Mareegta Rasmiga ah (Portal)' : t('websiteUrlLabel')}
                  </label>
                  <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded">
                    Online Portal
                  </span>
                </div>
                <div className="relative group">
                  <Globe className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors`} size={17} />
                  <input 
                    type="text" 
                    value={instData?.website || ''} 
                    onChange={e => setInstData({...instData, website: e.target.value})} 
                    className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-3.5 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                    placeholder="www.medibridge.health" 
                  />
                </div>
                <p className="text-[10px] text-gray-400 px-1">
                  {theme?.language === 'so' ? 'Websaydhka rasmiga ah ee xarunta iyo portal-ka bukaanada.' : 'Public facing hospital referral website and patient portal domain.'}
                </p>
              </div>

              {/* Physical Address */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <label className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                    {theme?.language === 'so' ? 'Xarunta Guud & Cinwaanka' : t('physicalAddressLabel')}
                  </label>
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                    Central Facility
                  </span>
                </div>
                <div className="relative group">
                  <MapPin className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors`} size={17} />
                  <input 
                    type="text" 
                    value={instData?.address || ''} 
                    onChange={e => setInstData({...instData, address: e.target.value})} 
                    className={`w-full ${isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4'} py-3.5 bg-gray-50/70 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 dark:focus:border-indigo-400 outline-none transition-all`} 
                    placeholder={t('physicalAddressPlaceholder')} 
                  />
                </div>
                <p className="text-[10px] text-gray-400 px-1">
                  {theme?.language === 'so' ? 'Goobta jireed ee xarunta dhexe ee lagu daabaco warbixinaha rasmiga ah.' : 'Physical headquarters printed on formal regulatory and medical board dossiers.'}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Clinical Letterhead Banners (Header & Footer) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-indigo-600 dark:text-indigo-400" />
                <h4 className="text-xs font-black uppercase tracking-wider text-gray-900 dark:text-white">
                  {theme?.language === 'so' ? 'Astaamaha Waraaqaha Caafimaadka & Shaabadaha (Clinical Letterhead Banners)' : 'Clinical Letterhead & Document Banners'}
                </h4>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                A4 Print Engine
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Header Banner Card */}
              <div className="p-5 rounded-3xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles size={14} className="text-indigo-500" />
                    <span>{theme?.language === 'so' ? 'Madaxa Warqadda (Header Banner)' : t('docHeaderImageLabel')}</span>
                  </span>
                  <span className="text-[9px] font-mono text-gray-400">1200 × 240 px</span>
                </div>

                <div className="relative group border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl h-36 flex items-center justify-center overflow-hidden bg-white dark:bg-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors">
                  {instData?.headerImageUrl ? (
                    <img src={instData.headerImageUrl} alt="Header" className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="text-center p-4">
                      <ImageIcon size={26} className="mx-auto text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300 block">
                        {theme?.language === 'so' ? 'Soo Gali Banner-ka Madaxa' : t('uploadHeaderPrompt')}
                      </span>
                      <span className="text-[9px] text-gray-400 block mt-0.5">PNG, JPG ilaa 5MB</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleHeaderImageUpload} />
                </div>

                {instData?.headerImageUrl && (
                  <div className="flex items-center justify-start gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-200/70 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                      <Upload size={13} />
                      <span>{t('changeBtn')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleHeaderImageUpload} />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveHeaderImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>{t('removeBtn')}</span>
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    {theme?.language === 'so' ? 'Qoraalka Madaxa (Fallback Text)' : t('headerTextFallbackLabel')}
                  </label>
                  <input 
                    type="text" 
                    value={instData?.headerText || ''} 
                    onChange={e => setInstData({...instData, headerText: e.target.value})} 
                    className="w-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all" 
                    placeholder={t('headerTextFallbackPlaceholder')} 
                  />
                </div>
              </div>

              {/* Footer Banner Card */}
              <div className="p-5 rounded-3xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    <span>{theme?.language === 'so' ? 'Gunta & Shaabadda (Footer Banner)' : t('docFooterImageLabel')}</span>
                  </span>
                  <span className="text-[9px] font-mono text-gray-400">1200 × 140 px</span>
                </div>

                <div className="relative group border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl h-36 flex items-center justify-center overflow-hidden bg-white dark:bg-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors">
                  {instData?.footerImageUrl ? (
                    <img src={instData.footerImageUrl} alt="Footer" className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="text-center p-4">
                      <ImageIcon size={26} className="mx-auto text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300 block">
                        {theme?.language === 'so' ? 'Soo Gali Banner-ka Gunta' : t('uploadFooterPrompt')}
                      </span>
                      <span className="text-[9px] text-gray-400 block mt-0.5">PNG, JPG ilaa 5MB</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleFooterImageUpload} />
                </div>

                {instData?.footerImageUrl && (
                  <div className="flex items-center justify-start gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-200/70 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                      <Upload size={13} />
                      <span>{t('changeBtn')}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleFooterImageUpload} />
                    </label>
                    <button
                      type="button"
                      onClick={handleRemoveFooterImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-400 rounded-xl text-xs font-bold transition-all border border-rose-200/60 dark:border-rose-800/40 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>{t('removeBtn')}</span>
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">
                    {theme?.language === 'so' ? 'Qoraalka Gunta (Confidentiality Fallback)' : t('footerTextFallbackLabel')}
                  </label>
                  <input 
                    type="text" 
                    value={instData?.footerText || ''} 
                    onChange={e => setInstData({...instData, footerText: e.target.value})} 
                    className="w-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all" 
                    placeholder={t('footerTextFallbackPlaceholder')} 
                  />
                </div>
              </div>
            </div>

            {/* Simulated Live Document Letterhead Simulator */}
            <div className="mt-4 p-5 rounded-3xl bg-gray-50/80 dark:bg-slate-900/60 border border-dashed border-gray-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Eye size={12} className="text-indigo-500" />
                  <span>{theme?.language === 'so' ? 'Tusaalaha Muuqaalka Waraaqaha Bukaanka (Live Clinical Letterhead Simulator)' : 'Live Document Letterhead Simulator'}</span>
                </span>
                <span className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200/60 font-bold">
                  Live Preview
                </span>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-gray-200/80 dark:border-slate-700/80 shadow-md space-y-4">
                {/* Header Simulator */}
                <div className="border-b border-gray-100 dark:border-slate-700 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center shrink-0">
                      {instData?.logoUrl ? (
                        <img src={instData.logoUrl} alt="Logo" className="w-8 h-8 object-contain" />
                      ) : (
                        <HeartPulse size={20} className="text-indigo-600 dark:text-indigo-400" />
                      )}
                    </div>
                    <div>
                      <h6 className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-tight">
                        {getUniversityDisplayName(instData, theme?.language)}
                      </h6>
                      <p className="text-[10px] text-gray-400 font-medium">
                        {instData?.headerText || 'Directorate of Clinical Services & International Referrals'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <span className="text-[9px] font-mono text-gray-400 block">{instData?.phone || '+252 61 500 8899'}</span>
                    <span className="text-[9px] font-mono text-indigo-500 block">{instData?.email || 'clinical@medibridge.health'}</span>
                  </div>
                </div>

                {/* Simulated Body Content */}
                <div className="py-2.5 px-3.5 rounded-xl bg-gray-50/70 dark:bg-slate-900/40 border border-gray-100 dark:border-slate-700/60 text-[11px] text-gray-500 dark:text-gray-400 flex flex-col sm:flex-row items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-700 dark:text-gray-300">Case ID: #MB-2026-881</span>
                    <span>•</span>
                    <span>Patient: Halima Abdi Omar</span>
                    <span>•</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Specialist Consultation (Cardiology)</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold shrink-0">SOAP Diagnosis Verified</span>
                </div>

                {/* Footer Simulator */}
                <div className="border-t border-gray-100 dark:border-slate-700 pt-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[9px] text-gray-400">
                  <p className="truncate max-w-md italic">
                    {instData?.footerText || 'This clinical record is confidential PHI and verified by the Medi-Bridge Medical Board.'}
                  </p>
                  <p className="font-mono shrink-0">
                    {instData?.address || 'Km4 Medical District, Mogadishu'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Save Bar */}
          <div className="pt-6 border-t border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span>
                {theme?.language === 'so' 
                  ? 'Dhammaan isbeddelada waxay si toos ah ugu kaydsamayaan xogta xarunta' 
                  : 'Configuration is automatically synchronized across all official medical records'}
              </span>
            </div>

            <Button 
              type="submit" 
              disabled={isInstSaved}
              className="h-12 px-8 rounded-2xl shadow-xl shadow-indigo-600/20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer"
            >
              {isInstSaved ? (
                <>
                  <Check size={18} strokeWidth={3} />
                  <span>{theme?.language === 'so' ? 'Xarunta Waa La Keydiyay!' : t('savedBtn')}</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>{theme?.language === 'so' ? 'Keydi Xogta Xarunta Caafimaadka' : t('saveDetailsBtn')}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
      )}
    </div>
  );
};
