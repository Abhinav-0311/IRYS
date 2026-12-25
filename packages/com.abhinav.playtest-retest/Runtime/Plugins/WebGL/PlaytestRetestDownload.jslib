mergeInto(LibraryManager.library, {
  PlaytestRetestDownloadRun: function (jsonPointer, fileNamePointer) {
    const json = UTF8ToString(jsonPointer);
    const file = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const download = document.createElement("a");
    download.href = url;
    download.download = UTF8ToString(fileNamePointer);
    document.body.appendChild(download);
    download.click();
    download.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
});
