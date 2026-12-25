using System;
using PlaytestRetest;
using UnityEngine;

public sealed class RetestSample : MonoBehaviour
{
    private enum Check { Checkpoint, Health }
    private const int Revision = 1;
    private const int MaxHealth = 100;
    private const int Columns = 5;
    private const int Rows = 3;
    private static readonly Vector2Int Spawn = new Vector2Int(0, 1);
    private static readonly Vector2Int Switch = new Vector2Int(1, 1);
    private static readonly Vector2Int Checkpoint = new Vector2Int(2, 1);
    private static readonly Vector2Int Exit = new Vector2Int(4, 1);
    private static readonly Vector2Int Hazard = new Vector2Int(1, 1);
    private static readonly Vector2Int Pickup = new Vector2Int(3, 1);
    private static readonly Color Background = new Color32(21, 34, 31, 255);
    private static readonly Color Board = new Color32(32, 50, 46, 255);
    private static readonly Color Cell = new Color32(46, 67, 61, 255);
    private static readonly Color Green = new Color32(136, 211, 171, 255);
    private static readonly Color Red = new Color32(243, 152, 135, 255);
    private static readonly Color Gold = new Color32(242, 216, 150, 255);

    [SerializeField] private string buildId = "candidate-001";
    [SerializeField] private bool restoreUnlockedExit = true;

    private Check check;
    private Vector2Int position;
    private bool exitUnlocked;
    private bool checkpointActive;
    private bool savedExitUnlocked;
    private bool restored;
    private bool hazardUsed;
    private bool pickupUsed;
    private bool finished;
    private int health;
    private string feedback;
    private string exportStatus;
    private GUIStyle title;
    private GUIStyle body;
    private GUIStyle centered;
    private GUIStyle button;

    private void Start()
    {
        Begin(Check.Checkpoint);
    }

    private void Begin(Check selected)
    {
        check = selected;
        position = Spawn;
        exitUnlocked = false;
        checkpointActive = false;
        savedExitUnlocked = false;
        restored = false;
        hazardUsed = false;
        pickupUsed = false;
        finished = false;
        health = MaxHealth;
        feedback = selected == Check.Checkpoint
            ? "Step on the switch, then activate the checkpoint."
            : "Step on the hazard, then collect the health pickup.";
        exportStatus = "";
        Playtest.BeginRun(selected == Check.Checkpoint ? "checkpoint-exit" : "health-pickup", Revision, buildId);
    }

    private void Update()
    {
        if (Input.GetKeyDown(KeyCode.Alpha1)) Begin(Check.Checkpoint);
        else if (Input.GetKeyDown(KeyCode.Alpha2)) Begin(Check.Health);
        else if (Input.GetKeyDown(KeyCode.N)) Begin(check);
        else if (Input.GetKeyDown(KeyCode.R)) Restore();
        else if (Input.GetKeyDown(KeyCode.E)) Export();
        else if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) Move(Vector2Int.right);
        else if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) Move(Vector2Int.left);
        else if (Input.GetKeyDown(KeyCode.DownArrow) || Input.GetKeyDown(KeyCode.S)) Move(Vector2Int.up);
        else if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W)) Move(Vector2Int.down);
    }

    private void Move(Vector2Int direction)
    {
        if (finished) return;
        Vector2Int next = position + direction;
        if (next.x < 0 || next.x >= Columns || next.y < 0 || next.y >= Rows) return;

        if (check == Check.Checkpoint)
        {
            if (next == Exit)
            {
                AttemptExit();
                return;
            }

            position = next;
            if (position == Switch && !exitUnlocked && !restored)
            {
                exitUnlocked = true;
                feedback = "Exit unlocked. Step on the checkpoint.";
            }
            else if (position == Checkpoint && !checkpointActive)
            {
                savedExitUnlocked = exitUnlocked;
                checkpointActive = true;
                feedback = savedExitUnlocked
                    ? "Checkpoint saved. Press R to restore it."
                    : "Checkpoint saved with the exit locked. Press N to retry.";
            }
            return;
        }

        position = next;
        if (position == Hazard && !hazardUsed)
        {
            hazardUsed = true;
            health -= 40;
            Playtest.Log("player_damaged");
            feedback = "Health fell to 60. Move to the health pickup.";
        }
        else if (position == Pickup && !pickupUsed)
        {
            pickupUsed = true;
            int before = health;
            health = Mathf.Min(MaxHealth, health + 25);
            Playtest.Log("health_pickup_collected");
            Playtest.Log(health > before ? "health_increased" : "health_unchanged");
            finished = true;
            feedback = health > before
                ? $"Pickup collected. Health rose from {before} to {health}."
                : "Pickup collected at full health. Press N to retry.";
        }
    }

    private void Restore()
    {
        if (check != Check.Checkpoint || !checkpointActive || restored || finished) return;
        position = Checkpoint;
        exitUnlocked = restoreUnlockedExit && savedExitUnlocked;
        restored = true;
        Playtest.Log("checkpoint_restored");
        feedback = "Checkpoint restored. Move right to try the exit.";
    }

    private void AttemptExit()
    {
        Playtest.Log("exit_attempted");
        if (exitUnlocked)
        {
            position = Exit;
            Playtest.Log("exit_opened");
            feedback = "Exit opened. The player got through.";
        }
        else
        {
            Playtest.Log("exit_blocked");
            feedback = "Exit stayed locked. The player was blocked.";
        }
        finished = true;
    }

    private void Export()
    {
        try
        {
            string destination = Playtest.ExportRun();
#if UNITY_WEBGL && !UNITY_EDITOR
            exportStatus = "Download requested.";
#else
            exportStatus = "Run saved. See the Unity Console for its path.";
#endif
            Debug.Log($"Playtest run exported: {destination}");
        }
        catch (Exception error)
        {
            exportStatus = "Export failed. Try again.";
            Debug.LogException(error);
        }
    }

    private void OnGUI()
    {
        if (title == null) CreateStyles();
        float scale = Mathf.Min(Screen.width / 800f, Screen.height / 500f);
        Matrix4x4 previous = GUI.matrix;
        GUI.matrix = Matrix4x4.TRS(
            new Vector3((Screen.width - 800 * scale) / 2, (Screen.height - 500 * scale) / 2),
            Quaternion.identity, new Vector3(scale, scale, 1));
        Fill(new Rect(0, 0, 800, 500), Background);
        GUI.Label(new Rect(34, 20, 500, 48), "Playtest Retest", title);
        GUI.Label(new Rect(571, 32, 195, 30), buildId, centered);
        if (GUI.Button(new Rect(34, 79, 192, 35), check == Check.Checkpoint ? "• Checkpoint  [1]" : "Checkpoint  [1]", button)) Begin(Check.Checkpoint);
        if (GUI.Button(new Rect(232, 79, 192, 35), check == Check.Health ? "• Health pickup  [2]" : "Health pickup  [2]", button)) Begin(Check.Health);
        GUI.Label(new Rect(477, 79, 288, 35), check == Check.Checkpoint
            ? $"Exit {(exitUnlocked ? "unlocked" : "locked")}"
            : $"Health  {health} / {MaxHealth}", centered);
        DrawBoard();
        GUI.Label(new Rect(36, 350, 727, 30), feedback, body);
        GUI.Label(new Rect(36, 389, 375, 30), "Move with arrow keys or WASD", body);
        GUI.enabled = check == Check.Checkpoint && checkpointActive && !restored && !finished;
        if (GUI.Button(new Rect(437, 387, 156, 38), "Restore  [R]", button)) Restore();
        GUI.enabled = true;
        if (GUI.Button(new Rect(601, 387, 164, 38), "Restart  [N]", button)) Begin(check);
        if (GUI.Button(new Rect(36, 439, 192, 38), "Export run  [E]", button)) Export();
        GUI.Label(new Rect(242, 440, 532, 34), exportStatus, body);
        GUI.matrix = previous;
    }

    private void DrawBoard()
    {
        Fill(new Rect(34, 127, 732, 211), Board);
        for (int row = 0; row < Rows; row++)
        {
            for (int column = 0; column < Columns; column++)
            {
                var cell = new Vector2Int(column, row);
                float x = 96 + 144 * column;
                float y = 147 + 60 * row;
                Fill(new Rect(x, y, 32, 32), Cell);
                if (check == Check.Checkpoint)
                {
                    if (cell == Switch) DrawMarker(x, y, Gold, "Switch");
                    else if (cell == Checkpoint) DrawMarker(x, y, checkpointActive ? Green : Gold, "Checkpoint");
                    else if (cell == Exit) DrawMarker(x, y, exitUnlocked ? Green : Red, "Exit");
                }
                else if (cell == Hazard) DrawMarker(x, y, hazardUsed ? Cell : Red, "Hazard");
                else if (cell == Pickup) DrawMarker(x, y, pickupUsed ? Cell : Green, "Pickup");
                if (cell == position)
                {
                    Fill(new Rect(x + 7, y + 7, 18, 18), Background);
                    Fill(new Rect(x + 10, y + 10, 12, 12), Color.white);
                }
            }
        }
    }

    private void DrawMarker(float x, float y, Color color, string name)
    {
        Fill(new Rect(x, y, 32, 32), color);
        GUI.Label(new Rect(x - 50, y + 33, 132, 19), name, centered);
    }

    private void CreateStyles()
    {
        body = new GUIStyle(GUI.skin.label) { fontSize = 17, normal = { textColor = Color.white } };
        centered = new GUIStyle(body) { alignment = TextAnchor.MiddleCenter, fontSize = 15 };
        title = new GUIStyle(body) { fontSize = 33, fontStyle = FontStyle.Bold };
        button = new GUIStyle(GUI.skin.button) { fontSize = 16 };
    }

    private static void Fill(Rect bounds, Color color)
    {
        Color previous = GUI.color;
        GUI.color = color;
        GUI.DrawTexture(bounds, Texture2D.whiteTexture);
        GUI.color = previous;
    }
}
