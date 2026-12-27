// Only present in the offline Android package.
interface Window {
  My2027Android?: {
    saveFile(filename: string, type: string, base64: string): void;
    printPage(): void;
    updateDiary(json:string):void;
    enableAlerts():void;
    alertsAllowed():boolean;
  };
}
