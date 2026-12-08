"""
Privacy Eye — Comprehensive Unit & Integration Tests:
Ocular Quality, Biological Blink State Machine, 25-Second Observation Challenge,
and Screen Presentation Attack Association Engine.
"""
import time
import numpy as np
import cv2

from app.ml.eye_analyzer import (
    EyeAnalyzer,
    BOTH_EYES_VISIBLE,
    LEFT_ONLY,
    RIGHT_ONLY,
    BOTH_EYES_NOT_VISIBLE,
    EYE_TOO_BLURRY,
    EYES_OBSCURED,
)
from app.ml.blink_engine import BlinkEngine
from app.ml.screen_detector import ScreenDetector
from app.ml.live_authenticity import live_authenticity_engine


# ── 1. EYE ANALYZER TESTS ──────────────────────────────────────────────────────

def test_eye_analyzer_both_visible():
    analyzer = EyeAnalyzer()
    img = np.ones((480, 640, 3), dtype=np.uint8) * 140
    # Add texture/gradients around eye positions with high contrast sclera & pupil
    cv2.circle(img, (260, 200), 22, (245, 245, 245), -1)
    cv2.circle(img, (260, 200), 10, (20, 15, 10), -1)
    cv2.circle(img, (380, 200), 22, (245, 245, 245), -1)
    cv2.circle(img, (380, 200), 10, (20, 15, 10), -1)

    face_box = [200, 120, 240, 260]
    landmarks = {
        "right_eye": [260, 200],
        "left_eye": [380, 200],
        "nose_tip": [320, 260],
        "right_mouth": [270, 320],
        "left_mouth": [370, 320],
    }

    res = analyzer.analyze(img, landmarks, face_box)
    assert res["left_eye_visible"] is True
    assert res["right_eye_visible"] is True
    assert res["eye_status"] == BOTH_EYES_VISIBLE
    assert res["overall_eye_quality"] >= 0.35
    assert not res["is_blurry"]


def test_eye_analyzer_blurry_eyes():
    analyzer = EyeAnalyzer()
    # Uniform low-frequency blurred image
    img = np.ones((480, 640, 3), dtype=np.uint8) * 130

    face_box = [200, 120, 240, 260]
    landmarks = {
        "right_eye": [260, 200],
        "left_eye": [380, 200],
        "nose_tip": [320, 260],
        "right_mouth": [270, 320],
        "left_mouth": [370, 320],
    }

    res = analyzer.analyze(img, landmarks, face_box)
    assert res["is_blurry"] is True or res["overall_eye_quality"] < 0.20
    assert res["eye_status"] in (EYE_TOO_BLURRY, BOTH_EYES_NOT_VISIBLE)


def test_eye_analyzer_sunglasses_obscured():
    analyzer = EyeAnalyzer()
    img = np.ones((480, 640, 3), dtype=np.uint8) * 160
    # Paint dark low-contrast sunglasses
    cv2.rectangle(img, (220, 170), (300, 230), (12, 12, 12), -1)
    cv2.rectangle(img, (340, 170), (420, 230), (12, 12, 12), -1)

    face_box = [200, 120, 240, 260]
    landmarks = {
        "right_eye": [260, 200],
        "left_eye": [380, 200],
        "nose_tip": [320, 260],
        "right_mouth": [270, 320],
        "left_mouth": [370, 320],
    }

    res = analyzer.analyze(img, landmarks, face_box)
    assert res["is_obscured"] is True
    assert res["eye_status"] == EYES_OBSCURED
    assert "EYE_SIGNAL_UNAVAILABLE" in res["reason_codes"]


# ── 2. BLINK ENGINE TESTS ──────────────────────────────────────────────────────

def test_blink_engine_biological_blink_detection():
    engine = BlinkEngine()
    session_id = "test_blink_sess_001"

    eye_data_open = {
        "eye_status": BOTH_EYES_VISIBLE,
        "is_blurry": False,
        "is_obscured": False,
        "overall_eye_quality": 0.85,
        "left_eye_quality": 0.85,
        "right_eye_quality": 0.85,
        "left_eye_visible": True,
        "right_eye_visible": True,
    }

    # Step 1: Open eyes (initial state)
    res1 = engine.update(session_id, openness=0.32, eye_analysis=eye_data_open, face_detected=True)
    assert res1["blink_count"] == 0
    assert not res1["is_timer_paused"]

    # Step 2: Eyes closing/closed (120ms later)
    sess = engine._get_or_create_session(session_id)
    sess["state"] = "CLOSED"
    sess["closed_since"] = time.time() - 0.15

    # Step 3: Eyes reopened -> Biological blink confirmed!
    res3 = engine.update(session_id, openness=0.31, eye_analysis=eye_data_open, face_detected=True)
    assert res3["blink_count"] == 1
    assert "BLINK_DETECTED" in res3["reason_codes"]


def test_blink_engine_pause_on_blurry_eyes():
    engine = BlinkEngine()
    session_id = "test_blink_sess_pause"

    eye_data_blurry = {
        "eye_status": EYE_TOO_BLURRY,
        "is_blurry": True,
        "is_obscured": False,
        "overall_eye_quality": 0.18,
        "left_eye_quality": 0.18,
        "right_eye_quality": 0.18,
        "left_eye_visible": True,
        "right_eye_visible": True,
    }

    res = engine.update(session_id, openness=0.25, eye_analysis=eye_data_blurry, face_detected=True)
    assert res["is_timer_paused"] is True
    assert "blur" in res["timer_pause_reason"].lower() or "blurry" in res["timer_pause_reason"].lower()
    assert res["continuous_observation_sec"] == 0.0


def test_blink_engine_30_second_reminder_without_confidence_decrease():
    """Requirement: If eyes do not blink in 30s, do not decrease confidence, just show a popup/reminder."""
    engine = BlinkEngine()
    session_id = "test_blink_sess_30s"

    eye_data_open = {
        "eye_status": BOTH_EYES_VISIBLE,
        "is_blurry": False,
        "is_obscured": False,
        "overall_eye_quality": 0.85,
        "left_eye_quality": 0.85,
        "right_eye_quality": 0.85,
        "left_eye_visible": True,
        "right_eye_visible": True,
    }

    # Initialize session
    engine.update(session_id, openness=0.32, eye_analysis=eye_data_open, face_detected=True)

    # Fast-forward observation to threshold (30.5s) with 0 blinks
    sess = engine._get_or_create_session(session_id)
    sess["observation_seconds"] = 30.5
    sess["blink_count"] = 0

    # Next update frame must trigger the 30s gentle reminder popup
    res = engine.update(session_id, openness=0.32, eye_analysis=eye_data_open, face_detected=True)
    assert res["show_popup"] is True
    assert res["challenge"]["active"] is True
    # Confidence MUST NOT be decreased (ceiling stays 1.0)
    assert res["liveness_ceiling"] == 1.0
    assert "BLINK_REMINDER_TRIGGERED" in res["reason_codes"]

    # When user blinks, reminder immediately resolves
    sess["state"] = "CLOSED"
    sess["closed_since"] = time.time() - 0.15
    res_blinked = engine.update(session_id, openness=0.32, eye_analysis=eye_data_open, face_detected=True)
    assert res_blinked["blink_count"] == 1
    assert res_blinked["show_popup"] is False
    assert res_blinked["challenge"]["active"] is False


# ── 3. SCREEN DETECTOR TESTS ──────────────────────────────────────────────────

def test_screen_detector_case_a_phone_beside_face():
    """Case A: Person holding phone beside face (IoF < 0.35) -> NOT an attack."""
    detector = ScreenDetector(live_decision_v2=False)
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 120

    # Target face in center
    face_box = [260, 140, 140, 180]

    # Draw a phone contour on the left edge (completely separate from face)
    cv2.rectangle(frame, (50, 200), (140, 360), (20, 20, 20), 4)

    res = detector.analyze(frame, face_box)
    assert res["presentation_attack"] is False
    assert res["screen_face_associated"] is False


def test_screen_detector_case_b_face_inside_screen_bezel():
    """Case B: Face presented inside phone bezel with high IoF -> PRESENTATION ATTACK."""
    detector = ScreenDetector(live_decision_v2=False)
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 80

    # Draw sharp rectangular smartphone bezel
    cv2.rectangle(frame, (170, 70), (470, 420), (15, 15, 15), 6)
    cv2.rectangle(frame, (180, 80), (460, 410), (160, 160, 160), -1)

    # Face strictly bounded inside the screen display
    face_box = [230, 140, 170, 200]

    res = detector.analyze(frame, face_box)
    assert res["phone_detected"] is True
    assert res["screen_face_associated"] is True
    assert res["presentation_attack"] is True
    assert res["presentation_attack_confidence"] >= 0.75
    assert "PHONE_PRESENTATION_DETECTED" in res["reason_codes"]


# ── 4. INTEGRATED PIPELINE END-TO-END TESTS ───────────────────────────────────

def test_live_authenticity_case_b_screen_presentation_override():
    """Verify that when a presentation attack is detected, confidence is set to 0.0%."""
    # Synthetic frame with a phone bezel surrounding a target face
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 80
    cv2.rectangle(frame, (170, 70), (470, 420), (15, 15, 15), 6)
    cv2.rectangle(frame, (180, 80), (460, 410), (150, 150, 150), -1)
    # Target face
    cv2.ellipse(frame, (320, 240), (70, 95), 0, 0, 360, (210, 190, 170), -1)
    cv2.circle(frame, (290, 220), 10, (40, 30, 20), -1)
    cv2.circle(frame, (350, 220), 10, (40, 30, 20), -1)

    _, buf = cv2.imencode(".jpg", frame)
    sess_id = f"test_e2e_case_b_{int(time.time())}"

    res = live_authenticity_engine.analyze_frame(buf.tobytes(), sess_id)

    if res.get("presentation_attack"):
        assert res["confidence"] == 0.0
        assert res["assessment"] == "POSSIBLE_REPLAY"
        assert res["presentation_risk"] == 1.0
        assert "A face appears to be displayed through a phone" in res["user_message"]


def test_screen_detector_handheld_mobile_phone():
    """Verify detection of a handheld smartphone with non-convex finger grips and rounded corners."""
    detector = ScreenDetector(live_decision_v2=False)
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 90

    # Draw a phone with finger tabs on left and right borders
    cv2.rectangle(frame, (200, 60), (440, 420), (20, 20, 20), 8)
    cv2.rectangle(frame, (210, 70), (430, 410), (140, 140, 140), -1)
    # Add finger bumps along the vertical bezel
    cv2.circle(frame, (200, 200), 16, (170, 130, 110), -1)
    cv2.circle(frame, (440, 220), 16, (170, 130, 110), -1)

    # Face inside the smartphone display
    face_box = [250, 130, 140, 180]
    res = detector.analyze(frame, face_box)

    assert res["presentation_attack"] is True
    assert res["presentation_attack_confidence"] >= 0.80
    assert "PHONE_PRESENTATION_DETECTED" in res["reason_codes"]


def test_external_phone_not_overridden_by_prior_liveness():
    """Verify that external phone/screen presentation is never overridden to non-attack even with prior liveness or tall smartphone ratio."""
    detector = ScreenDetector(live_decision_v2=False)
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 80
    cv2.rectangle(frame, (170, 70), (470, 420), (15, 15, 15), 6)
    cv2.rectangle(frame, (180, 80), (460, 410), (160, 160, 160), -1)
    # Portrait phone with area_ratio > 4.5 (like holding a smartphone close to webcam)
    face_box = [265, 180, 110, 130]

    res_static = detector.analyze(frame, face_box, is_liveness_proven=False)
    assert res_static["presentation_attack"] is True

    # Even with prior liveness proven, phone screen must remain blocked (never BACKGROUND_SCREEN_NON_ATTACK)
    res_live = detector.analyze(frame, face_box, is_liveness_proven=True)
    assert res_live["presentation_attack"] is True
    assert res_live["presentation_attack_confidence"] >= 0.75
    assert "BACKGROUND_SCREEN_NON_ATTACK" not in res_live["reason_codes"]


def test_external_device_in_scene_blocks_real_human_and_confidence():
    """When any mobile phone external device is seen (beside face or enclosing), real human label & confidence ratio are hidden."""
    from tests.test_live_decision_v2_regression import _get_test_face_frame

    base_bytes = _get_test_face_frame()
    frame = cv2.imdecode(np.frombuffer(base_bytes, np.uint8), cv2.IMREAD_COLOR)
    # Draw crisp portrait smartphone beside real face (left margin, clear of center face)
    cv2.rectangle(frame, (24, 90), (144, 340), (12, 12, 12), 6)
    cv2.rectangle(frame, (32, 100), (136, 330), (200, 200, 200), -1)

    ok, buf = cv2.imencode(".jpg", frame)
    assert ok
    engine = live_authenticity_engine.__class__(live_decision_v2=True)
    sess_id = f"test_phone_aside_{int(time.time() * 1000)}"
    res = engine.analyze_frame(buf.tobytes(), sess_id)

    assert res["face_detected"] is True
    assert res["phone_detected"] is True
    assert res["assessment"] in ("EXTERNAL_DEVICE_DETECTED", "POSSIBLE_REPLAY")
    assert res["confidence"] == 0.0
    assert res["hide_confidence_ratio"] is True
    assert res["is_liveness_proven"] is False
    assert "real human" not in res["category_label"].lower()


def test_phone_presentation_with_prior_liveness_still_blocked():
    """Reproduces screenshot bug: 18 prior blinks + active rotation must NOT allow a phone displaying a face to read as Real human face."""
    from tests.test_live_decision_v2_regression import _get_test_face_frame

    engine = live_authenticity_engine.__class__(live_decision_v2=True)
    sess_id = f"test_prior_blinks_phone_{int(time.time() * 1000)}"
    # Seed prior human blinks and head rotation like the user's screenshot session
    sess_blink = engine._blink_engine._get_or_create_session(sess_id)
    sess_blink["blink_count"] = 18
    sess_blink["last_blink_timestamp"] = time.time() - 1.2
    engine._session_guided_tasks[sess_id] = {
        "smile_frames": 10,
        "teeth_detected": True,
        "max_mouth_ratio": 1.35,
        "blink_count": 18,
        "blinks_verified": True,
        "rotation_verified": True,
        "yaw_min": -18.0,
        "yaw_max": 18.0,
        "last_yaw": 0.0,
        "rotation_frames": 10,
        "smooth_rotations": 3,
        "sharp_during_rotation": True,
        "task_1_smile": {"marked": True, "mouth_ratio": 1.35, "label": "Smile Verified"},
        "task_2_blinks": {"marked": True, "blink_count": 18, "label": "18 blinks"},
        "task_3_rotation": {"marked": True, "yaw_span": 36.0, "label": "rotation"},
    }

    base_bytes = _get_test_face_frame()
    frame = cv2.imdecode(np.frombuffer(base_bytes, np.uint8), cv2.IMREAD_COLOR)
    # Tall portrait smartphone bezel enclosing the face (area_ratio > 4.5 test case too)
    cv2.rectangle(frame, (170, 30), (470, 465), (15, 15, 15), 8)
    ok, buf = cv2.imencode(".jpg", frame)
    assert ok

    res = engine.analyze_frame(buf.tobytes(), sess_id)
    assert res["face_detected"] is True
    assert res["phone_detected"] is True
    assert res["assessment"] in ("POSSIBLE_REPLAY", "EXTERNAL_DEVICE_DETECTED")
    assert res["confidence"] == 0.0
    assert res["hide_confidence_ratio"] is True
    assert res["is_liveness_proven"] is False
    assert "BACKGROUND_SCREEN_NON_ATTACK" not in res["reason_codes"]
    assert "real human" not in res["category_label"].lower()


def test_static_eyes_face_body_and_no_blink_flags_photo_or_non_human():
    """During 5-7s window shows INTERPRETING_LIVENESS; after >= 6s stationary/no-blink flags POTENTIAL_NON_HUMAN_OR_PHOTO."""
    from tests.test_live_decision_v2_regression import _get_test_face_frame

    engine = live_authenticity_engine.__class__(live_decision_v2=True)
    sess_id = f"test_static_photo_nonhuman_{int(time.time() * 1000)}"
    res_early = None
    for i in range(10):
        frame_bytes = _get_test_face_frame(shift_x=(i % 2), shift_y=((i % 4) // 2))
        res_early = engine.analyze_frame(frame_bytes, sess_id)

    assert res_early is not None
    assert res_early["blink_count"] == 0
    assert res_early["assessment"] == "INTERPRETING_LIVENESS"
    assert res_early["hide_confidence_ratio"] is True

    # Advance both session interpretation elapsed time and still_since past 6.0s (5-7s window complete)
    engine._session_start_time[sess_id] -= 6.5
    engine._session_prev_rois[sess_id]["still_since"] -= 6.5
    res = engine.analyze_frame(_get_test_face_frame(shift_x=1, shift_y=0), sess_id)

    assert res["blink_count"] == 0
    assert res["assessment"] == "POTENTIAL_NON_HUMAN_OR_PHOTO"
    assert res["confidence"] == 0.0
    assert res["hide_confidence_ratio"] is True
    assert "photographic" in res["category_label"].lower()
    assert res["motion_telemetry"]["static_duration_sec"] >= 6.0
    assert res["motion_telemetry"]["is_static_or_photographic"] is True


def test_blinking_and_moving_face_confirmed_real_human_after_interpretation():
    """After 5-7s interpretation with verified blink & 3D/face motion, real human passes cleanly (even with wall contours behind)."""
    from tests.test_live_decision_v2_regression import _get_test_face_frame

    engine = live_authenticity_engine.__class__(live_decision_v2=True)
    sess_id = f"test_live_blink_safe_{int(time.time() * 1000)}"
    res = None
    for i in range(11):
        res = engine.analyze_frame(_get_test_face_frame(shift_x=(i % 4) * 3), sess_id)
        if i == 5:
            sess = engine._blink_engine._get_or_create_session(sess_id)
            sess["blink_count"] = 2
            sess["last_blink_timestamp"] = time.time() - 0.5
        if i == 9:
            engine._session_start_time[sess_id] -= 6.5

    assert res is not None
    assert res["assessment"] in ("REAL_HUMAN_FACE", "LIKELY_HUMAN_FACE", "HUMAN_FACE_DETECTED")
    assert res["motion_telemetry"]["eyes_blinking"] is True
    assert res["hide_confidence_ratio"] is False
    assert res["confidence"] >= 60.0


def test_non_rectangular_room_hull_does_not_trigger_fake_phone_attack():
    """Over-ear headphones, fragmented room contours, or wide wall TV behind shoulder must not trigger fake phone blocks."""
    from tests.test_live_decision_v2_regression import _get_test_face_frame

    frame = cv2.imdecode(np.frombuffer(_get_test_face_frame(), np.uint8), cv2.IMREAD_COLOR)
    # Draw wide landscape wall TV far on left background (not handheld portrait phone) + doorframe line on right
    cv2.rectangle(frame, (15, 70), (165, 165), (25, 25, 25), -1)
    cv2.line(frame, (520, 40), (520, 440), (60, 60, 60), 3)

    detector = ScreenDetector(live_decision_v2=True)
    f = live_authenticity_engine.detect_face(frame)
    res = detector.analyze(frame, f["box"])
    assert res["phone_detected"] is False
    assert res["screen_face_associated"] is False




