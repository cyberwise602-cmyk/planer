// Only present in the offline Android package.
interface Window {
  My2027Android?: {
    saveFile(filename: string, type: string, base64: string): void;
    printPage(): void;
    updateDiary(json:string):void;
    checkAlerts():void;
    testWater(hidden:boolean):void;
    adhanPlaying():boolean;
    stopAdhan():void;
    exactAllowed():boolean;
    alertSettings(exact:boolean):void;
    enableAlerts():void;
    alertsAllowed():boolean;
  };
}
