using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using UnityEngine;

namespace PlaytestRetest
{
    /// <summary>Records one manual playtest run at a time on the Unity main thread.</summary>
    public static class Playtest
    {
        private const int MaxEvents = 2048;
        private static readonly Regex Identifier = new Regex(@"\A[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}\z");
        private static readonly Regex EventName = new Regex(@"\A[a-z][a-z0-9_]{0,63}\z");

        [Serializable]
        private sealed class Run
        {
            public int schemaVersion = 1;
            public string checkId;
            public int checkRevision;
            public string runId;
            public string buildId;
            public string platform;
            public List<string> events = new List<string>();
        }

        private static Run currentRun;
        private static bool eventLimitExceeded;

#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")]
        private static extern void PlaytestRetestDownloadRun(string json, string fileName);
#endif

        /// <summary>Starts a new run and replaces any previous in-memory capture.</summary>
        public static void BeginRun(string checkId, int checkRevision, string buildId)
        {
            Validate(checkId, Identifier, nameof(checkId));
            Validate(buildId, Identifier, nameof(buildId));
            if (checkRevision < 1)
                throw new ArgumentOutOfRangeException(nameof(checkRevision), "Revision must be positive.");

            currentRun = new Run
            {
                checkId = checkId,
                checkRevision = checkRevision,
                runId = Guid.NewGuid().ToString("N"),
                buildId = buildId,
                platform = Application.platform.ToString()
            };
            eventLimitExceeded = false;
        }

        /// <summary>Appends a gameplay event in observation order.</summary>
        public static void Log(string eventName)
        {
            Run run = GetRun();
            Validate(eventName, EventName, nameof(eventName));
            if (run.events.Count >= MaxEvents)
            {
                eventLimitExceeded = true;
                throw new InvalidOperationException("Run exceeded 2048 events. Start a new run.");
            }

            run.events.Add(eventName);
        }

        /// <summary>Serializes the current snapshot without closing the run.</summary>
        public static string ExportJson()
        {
            Run run = GetRun();
            if (eventLimitExceeded)
                throw new InvalidOperationException("An overflowed run cannot be exported.");

            return JsonUtility.ToJson(run, true);
        }

        /// <summary>Returns the requested WebGL download name or the native file path.</summary>
        public static string ExportRun()
        {
            string json = ExportJson();
            string fileName = $"playtest-{currentRun.checkId}-{currentRun.runId}.json";
#if UNITY_WEBGL && !UNITY_EDITOR
            PlaytestRetestDownloadRun(json, fileName);
            return fileName;
#else
            string directory = Application.persistentDataPath;
            if (string.IsNullOrEmpty(directory))
                throw new PlatformNotSupportedException("This player has no persistent data path.");

            Directory.CreateDirectory(directory);
            string path = Path.Combine(directory, fileName);
            File.WriteAllText(path, json);
            return path;
#endif
        }

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
        private static void Reset()
        {
            currentRun = null;
            eventLimitExceeded = false;
        }

        private static Run GetRun()
        {
            if (currentRun == null)
                throw new InvalidOperationException("Call Playtest.BeginRun before recording or exporting.");

            return currentRun;
        }

        private static void Validate(string value, Regex pattern, string parameter)
        {
            if (value == null || !pattern.IsMatch(value))
                throw new ArgumentException("Invalid playtest identifier or event name.", parameter);
        }
    }
}
