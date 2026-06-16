import { useEffect } from 'react';
import { useAppStore } from '../store/useStore';
import { format, parseISO } from 'date-fns';

export function useAutoBackup() {
  const { settings, updateSettings } = useAppStore();

  useEffect(() => {
    const autoBackupSetting = settings?.autoBackupSettings;
    if (!autoBackupSetting || autoBackupSetting.frequency === 'None') return;

    const checkAutoBackup = () => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      const { frequency, time: backupTime, lastBackupDate } = autoBackupSetting;
      const [targetHour, targetMinute] = backupTime.split(':').map(Number);
      
      const isTimeReached = currentHour > targetHour || (currentHour === targetHour && currentMinute >= targetMinute);
      
      if (!isTimeReached) return;

      let shouldBackup = false;
      const today = format(now, 'yyyy-MM-dd');
      
      const lastAutoBackup = autoBackupSetting.lastAutoBackupDate;
      const lastDateObj = lastAutoBackup ? parseISO(lastAutoBackup) : null;
      
      if (!lastDateObj) {
        shouldBackup = true;
      } else {
        const diffDays = Math.floor((now.getTime() - lastDateObj.getTime()) / (1000 * 60 * 60 * 24));
        const lastBackupStr = format(lastDateObj, 'yyyy-MM-dd');
        
        if (frequency === 'Daily' && today !== lastBackupStr) {
          shouldBackup = true;
        } else if (frequency === 'Weekly' && diffDays >= 7) {
          shouldBackup = true;
        } else if (frequency === 'Monthly' && diffDays >= 30) {
          shouldBackup = true;
        }
      }

      if (shouldBackup) {
        try {
          const stateStr = localStorage.getItem('bizincome-storage');
          if (stateStr) {
            const parsed = JSON.parse(stateStr);
            const blob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json' });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `BizIncome_AutoBackup_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.json`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            updateSettings({
              autoBackupSettings: {
                ...autoBackupSetting,
                lastAutoBackupDate: new Date().toISOString()
              }
            });
          }
        } catch (e) {
          console.warn('Auto backup skipped:', e);
        }
      }
    };

    const intervalId = setInterval(checkAutoBackup, 60000); // Check every minute
    checkAutoBackup(); // Check immediately on mount
    
    return () => clearInterval(intervalId);
  }, [settings?.autoBackupSettings, updateSettings]);
}
