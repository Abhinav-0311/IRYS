using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class BuildRetestSample
{
    private const string ScenePath = "Assets/Scenes/RetestSample.unity";

    [MenuItem("Playtest Retest/Build both WebGL variants")]
    public static void BuildBoth()
    {
        if (!Application.isBatchMode && !EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        var sample = OpenSample();
        var settings = new SerializedObject(sample);
        string originalId = settings.FindProperty("buildId").stringValue;
        bool originalRestore = settings.FindProperty("restoreUnlockedExit").boolValue;
        string originalProduct = PlayerSettings.productName;
        var originalCompression = PlayerSettings.WebGL.compressionFormat;
        try
        {
            PlayerSettings.productName = "Playtest Retest";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            BuildVariant("baseline", "baseline-001", false);
            BuildVariant("candidate", "candidate-001", true);
        }
        finally
        {
            PlayerSettings.productName = originalProduct;
            PlayerSettings.WebGL.compressionFormat = originalCompression;
            SetVariant(originalId, originalRestore);
        }
    }

    private static RetestSample OpenSample()
    {
        var scene = File.Exists(ScenePath)
            ? EditorSceneManager.OpenScene(ScenePath)
            : EditorSceneManager.NewScene(NewSceneSetup.EmptyScene);
        foreach (var root in scene.GetRootGameObjects())
        {
            if (root.TryGetComponent(out RetestSample existing)) return existing;
        }

        var camera = new GameObject("Main Camera", typeof(Camera)).GetComponent<Camera>();
        camera.tag = "MainCamera";
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color32(21, 34, 31, 255);
        var sample = new GameObject("Retest Sample", typeof(RetestSample)).GetComponent<RetestSample>();
        Directory.CreateDirectory("Assets/Scenes");
        return sample;
    }

    private static void BuildVariant(string folder, string id, bool restoreUnlockedExit)
    {
        SetVariant(id, restoreUnlockedExit);
        var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
        {
            scenes = new[] { ScenePath },
            locationPathName = Path.Combine("Builds", "WebGL", folder),
            target = BuildTarget.WebGL
        });
        if (report.summary.result != BuildResult.Succeeded)
            throw new InvalidOperationException($"{id} WebGL build result: {report.summary.result}.");
        Debug.Log($"{id} WebGL build succeeded.");
    }

    private static void SetVariant(string id, bool restoreUnlockedExit)
    {
        var settings = new SerializedObject(OpenSample());
        settings.FindProperty("buildId").stringValue = id;
        settings.FindProperty("restoreUnlockedExit").boolValue = restoreUnlockedExit;
        settings.ApplyModifiedPropertiesWithoutUndo();
        if (!EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), ScenePath))
            throw new InvalidOperationException("Could not save the retest sample scene.");
    }
}
