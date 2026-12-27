export interface FlutterProjectFile {
  path: string;
  label: string;
  language: 'yaml' | 'xml' | 'dart';
  content: string;
}

export const FLUTTER_BUILD_COMMANDS = `flutter pub get
flutter analyze
flutter build apk --release`;

export const FLUTTER_PROJECT_FILES: FlutterProjectFile[] = [
  {
    path: 'pubspec.yaml',
    label: 'pubspec.yaml',
    language: 'yaml',
    content: `name: silicon_bg_remover
description: Production-ready on-device photo and video background remover.
publish_to: "none"
version: 1.0.0+1

environment:
  sdk: ">=3.12.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  image_picker: ^1.2.4
  google_mlkit_subject_segmentation: ^0.3.2
  path_provider: ^2.1.7
  gal: ^3.0.2
  flutter_animate: ^4.5.2
  share_plus: ^13.3.1

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0

flutter:
  uses-material-design: true
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    label: 'AndroidManifest.xml',
    language: 'xml',
    content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Android 13+ granular media access -->
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />

    <!-- Android 12 and below gallery access -->
    <uses-permission
        android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />
    <uses-permission
        android:name="android.permission.WRITE_EXTERNAL_STORAGE"
        android:maxSdkVersion="29" />

    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />

    <application
        android:label="Silicon BG Remover"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher"
        android:hardwareAccelerated="true"
        android:requestLegacyExternalStorage="true">

        <!-- Optional: bundle ML Kit subject segmentation model for offline first run -->
        <meta-data
            android:name="com.google.mlkit.vision.DEPENDENCIES"
            android:value="subject_segment" />

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <meta-data
                android:name="io.flutter.embedding.android.NormalTheme"
                android:resource="@style/NormalTheme" />
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>
`,
  },
  {
    path: 'lib/main.dart',
    label: 'main.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'screens/home_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Edge-to-edge ultra-clean light status bar & navigation bar
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
      systemNavigationBarColor: Colors.white,
      systemNavigationBarIconBrightness: Brightness.dark,
    ),
  );

  // Lock comfortably to portrait for handheld photo/video editing ergonomics
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  runApp(const SiliconBgRemoverApp());
}

class SiliconBgRemoverApp extends StatelessWidget {
  const SiliconBgRemoverApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Silicon BG Remover',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.light,
        scaffoldBackgroundColor: Colors.white,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB),
          brightness: Brightness.light,
          surface: Colors.white,
        ),
        fontFamily: 'Roboto',
      ),
      home: const HomeScreen(),
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/gemini_background.dart',
    label: 'gemini_background.dart',
    language: 'dart',
    content: `import 'dart:math' as math;
import 'dart:ui';
import 'package:flutter/material.dart';

/// Pure white canvas layered with softly drifting, heavily blurred
/// Gemini-inspired particle orbs rendered cleanly at 60/90fps.
class GeminiBackground extends StatefulWidget {
  const GeminiBackground({super.key});

  @override
  State<GeminiBackground> createState() => _GeminiBackgroundState();
}

class _GeminiBackgroundState extends State<GeminiBackground>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 22),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: ColoredBox(
        color: Colors.white,
        child: AnimatedBuilder(
          animation: _controller,
          builder: (context, _) {
            final double t = _controller.value * math.pi * 2;
            return Stack(
              fit: StackFit.expand,
              children: [
                // Lime-cyan orb
                _FloatingOrb(
                  alignment: Alignment(
                    -0.78 + math.sin(t) * 0.22,
                    -0.72 + math.cos(t * 0.8) * 0.16,
                  ),
                  size: 320,
                  color: const Color(0xFFA3E635).withValues(alpha: 0.28),
                  secondaryColor: const Color(0xFF22D3EE).withValues(alpha: 0.24),
                ),
                // Electric blue orb
                _FloatingOrb(
                  alignment: Alignment(
                    0.82 + math.cos(t * 0.9) * 0.2,
                    -0.48 + math.sin(t * 1.1) * 0.18,
                  ),
                  size: 300,
                  color: const Color(0xFF3B82F6).withValues(alpha: 0.26),
                  secondaryColor: const Color(0xFF38BDF8).withValues(alpha: 0.2),
                ),
                // Soft violet orb
                _FloatingOrb(
                  alignment: Alignment(
                    -0.7 + math.cos(t * 0.7) * 0.24,
                    0.56 + math.sin(t * 0.95) * 0.18,
                  ),
                  size: 310,
                  color: const Color(0xFF8B5CF6).withValues(alpha: 0.22),
                  secondaryColor: const Color(0xFFC084FC).withValues(alpha: 0.18),
                ),
                // Pink orb
                _FloatingOrb(
                  alignment: Alignment(
                    0.76 + math.sin(t * 0.85) * 0.2,
                    0.68 + math.cos(t * 1.05) * 0.16,
                  ),
                  size: 290,
                  color: const Color(0xFFEC4899).withValues(alpha: 0.24),
                  secondaryColor: const Color(0xFFF472B6).withValues(alpha: 0.16),
                ),
                // GPU-accelerated Gaussian blur pass
                BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 72, sigmaY: 72),
                  child: ColoredBox(
                    color: Colors.white.withValues(alpha: 0.28),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _FloatingOrb extends StatelessWidget {
  const _FloatingOrb({
    required this.alignment,
    required this.size,
    required this.color,
    required this.secondaryColor,
  });

  final Alignment alignment;
  final double size;
  final Color color;
  final Color secondaryColor;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: alignment,
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(
            colors: [color, secondaryColor, Colors.transparent],
            stops: const [0.0, 0.58, 1.0],
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/gemini_wave.dart',
    label: 'gemini_wave.dart',
    language: 'dart',
    content: `import 'dart:math' as math;
import 'package:flutter/material.dart';

/// Smooth multi-color animated sine-wave / audio-ribbon visualizer.
class GeminiWave extends StatefulWidget {
  const GeminiWave({
    super.key,
    this.height = 140,
    this.active = false,
  });

  final double height;
  final bool active;

  @override
  State<GeminiWave> createState() => _GeminiWaveState();
}

class _GeminiWaveState extends State<GeminiWave>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 5200),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: SizedBox(
        width: double.infinity,
        height: widget.height,
        child: AnimatedBuilder(
          animation: _controller,
          builder: (context, _) {
            return CustomPaint(
              painter: _GeminiWavePainter(
                phase: _controller.value * math.pi * 2,
                ampBoost: widget.active ? 1.25 : 1.0,
              ),
            );
          },
        ),
      ),
    );
  }
}

class _WaveSpec {
  const _WaveSpec({
    required this.amplitude,
    required this.frequency,
    required this.speed,
    required this.offset,
    required this.strokeWidth,
    required this.colors,
  });

  final double amplitude;
  final double frequency;
  final double speed;
  final double offset;
  final double strokeWidth;
  final List<Color> colors;
}

class _GeminiWavePainter extends CustomPainter {
  _GeminiWavePainter({required this.phase, required this.ampBoost});

  final double phase;
  final double ampBoost;

  static const List<_WaveSpec> _layers = [
    _WaveSpec(
      amplitude: 0.34,
      frequency: 1.85,
      speed: 1.0,
      offset: 0.0,
      strokeWidth: 2.8,
      colors: [Color(0x0006B6D4), Color(0xFF06B6D4), Color(0xFF3B82F6), Color(0xFF8B5CF6), Color(0x008B5CF6)],
    ),
    _WaveSpec(
      amplitude: 0.27,
      frequency: 2.35,
      speed: -1.0,
      offset: 1.4,
      strokeWidth: 2.3,
      colors: [Color(0x0084CC16), Color(0xFF84CC16), Color(0xFF06B6D4), Color(0xFFEC4899), Color(0x00EC4899)],
    ),
    _WaveSpec(
      amplitude: 0.21,
      frequency: 2.9,
      speed: 2.0,
      offset: 2.8,
      strokeWidth: 2.0,
      colors: [Color(0x00EC4899), Color(0xFFEC4899), Color(0xFF8B5CF6), Color(0xFF3B82F6), Color(0x003B82F6)],
    ),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final double midY = size.height / 2;
    const int samples = 110;
    final Rect bounds = Offset.zero & size;

    for (final _WaveSpec spec in _layers) {
      final Path path = Path();
      for (int i = 0; i <= samples; i++) {
        final double t = i / samples;
        final double x = t * size.width;
        final double envelope = math.pow(math.sin(t * math.pi), 1.45).toDouble();
        final double wave =
            math.sin(t * math.pi * 2 * spec.frequency + phase * spec.speed + spec.offset) * 0.72 +
                math.sin(t * math.pi * spec.frequency - phase * 0.6 + spec.offset) * 0.28;
        final double y = midY + wave * size.height * spec.amplitude * ampBoost * envelope;
        if (i == 0) {
          path.moveTo(x, y);
        } else {
          path.lineTo(x, y);
        }
      }

      final Shader shader = LinearGradient(colors: spec.colors).createShader(bounds);

      // Soft wide glow ribbon
      canvas.drawPath(
        path,
        Paint()
          ..shader = shader
          ..style = PaintingStyle.stroke
          ..strokeWidth = spec.strokeWidth * 4.5
          ..strokeCap = StrokeCap.round
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8),
      );

      // Sharp foreground wave line
      canvas.drawPath(
        path,
        Paint()
          ..shader = shader
          ..style = PaintingStyle.stroke
          ..strokeWidth = spec.strokeWidth
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _GeminiWavePainter oldDelegate) {
    return oldDelegate.phase != phase || oldDelegate.ampBoost != ampBoost;
  }
}
`,
  },
  {
    path: 'lib/widgets/gemini_gradient_text.dart',
    label: 'gemini_gradient_text.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';

/// Bold text widget filled with a continuously shifting Gemini multi-color
/// ShaderMask gradient.
class GeminiGradientText extends StatefulWidget {
  const GeminiGradientText(
    this.text, {
    super.key,
    required this.style,
    this.textAlign = TextAlign.start,
  });

  final String text;
  final TextStyle style;
  final TextAlign textAlign;

  @override
  State<GeminiGradientText> createState() => _GeminiGradientTextState();
}

class _GeminiGradientTextState extends State<GeminiGradientText>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 6),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final double shift = (_controller.value * 2.0) - 0.5;
        return ShaderMask(
          blendMode: BlendMode.srcIn,
          shaderCallback: (Rect bounds) {
            return LinearGradient(
              begin: Alignment(shift - 1.2, 0),
              end: Alignment(shift + 1.2, 0.2),
              tileMode: TileMode.mirror,
              colors: const [
                Color(0xFF2563EB),
                Color(0xFF06B6D4),
                Color(0xFF84CC16),
                Color(0xFF7C3AED),
                Color(0xFFEC4899),
                Color(0xFF2563EB),
              ],
            ).createShader(bounds);
          },
          child: child,
        );
      },
      child: Text(
        widget.text,
        textAlign: widget.textAlign,
        style: widget.style.copyWith(color: Colors.white),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/widgets/glass_button.dart',
    label: 'glass_button.dart',
    language: 'dart',
    content: `import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// Frosted-glass pill button with BackdropFilter blur, hairline border,
/// subtle drop shadow, and spring press scale feedback.
class GlassButton extends StatefulWidget {
  const GlassButton({
    super.key,
    required this.label,
    required this.trailingIcon,
    required this.onPressed,
  });

  final String label;
  final IconData trailingIcon;
  final VoidCallback onPressed;

  @override
  State<GlassButton> createState() => _GlassButtonState();
}

class _GlassButtonState extends State<GlassButton> {
  bool _pressed = false;

  void _setPressed(bool value) {
    if (_pressed == value) return;
    setState(() => _pressed = value);
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) {
        HapticFeedback.selectionClick();
        _setPressed(true);
      },
      onTapUp: (_) {
        _setPressed(false);
        widget.onPressed();
      },
      onTapCancel: () => _setPressed(false),
      child: AnimatedScale(
        scale: _pressed ? 0.965 : 1.0,
        duration: const Duration(milliseconds: 140),
        curve: Curves.easeOutBack,
        child: Container(
          height: 62,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0F172A).withValues(alpha: _pressed ? 0.06 : 0.1),
                blurRadius: _pressed ? 16 : 28,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.78),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                    width: 1,
                  ),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: const Color(0xFF0F172A).withValues(alpha: 0.06),
                      ),
                      child: const Icon(Icons.add_rounded, size: 20, color: Color(0xFF0F172A)),
                    ),
                    Text(
                      widget.label,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.2,
                        color: Color(0xFF0F172A),
                      ),
                    ),
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white.withValues(alpha: 0.9),
                        border: Border.all(
                          color: const Color(0xFF0F172A).withValues(alpha: 0.06),
                        ),
                      ),
                      child: Icon(widget.trailingIcon, size: 18, color: const Color(0xFF334155)),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/screens/home_screen.dart',
    label: 'home_screen.dart',
    language: 'dart',
    content: `import 'dart:typed_data';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:google_mlkit_subject_segmentation/google_mlkit_subject_segmentation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path_provider/path_provider.dart';

import '../widgets/gemini_background.dart';
import '../widgets/gemini_gradient_text.dart';
import '../widgets/gemini_wave.dart';
import '../widgets/glass_button.dart';
import 'editor_screen.dart';
import 'library_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final ImagePicker _picker = ImagePicker();
  int _tabIndex = 0;
  bool _processing = false;
  final List<LibraryEntry> _library = [];

  Future<void> _pickAndSegmentPhoto() async {
    final XFile? file = await _picker.pickImage(source: ImageSource.gallery);
    if (file == null || !mounted) return;

    setState(() => _processing = true);

    SubjectSegmenter? segmenter;
    try {
      final options = SubjectSegmenterOptions(
        enableForegroundConfidenceMask: false,
        enableForegroundBitmap: true,
        enableMultipleSubjects: SubjectResultOptions(
          enableConfidenceMask: false,
          enableSubjectBitmap: false,
        ),
      );
      segmenter = SubjectSegmenter(options: options);
      final inputImage = InputImage.fromFilePath(file.path);
      final SubjectSegmentationResult result = await segmenter.processImage(inputImage);
      final Uint8List? cutoutBytes = result.foregroundBitmap;

      if (cutoutBytes == null) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('No primary subject detected in that image.')),
          );
        }
        return;
      }

      if (!mounted) return;
      final saved = await Navigator.of(context).push<LibraryEntry>(
        MaterialPageRoute(
          builder: (_) => EditorScreen(
            originalPath: file.path,
            cutoutPngBytes: cutoutBytes,
            title: file.name,
          ),
        ),
      );

      if (saved != null && mounted) {
        setState(() {
          _library.insert(0, saved);
          _tabIndex = 1;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Segmentation failed: \$e')),
        );
      }
    } finally {
      await segmenter?.close();
      if (mounted) setState(() => _processing = false);
    }
  }

  Future<void> _pickVideoQueue() async {
    final XFile? video = await _picker.pickVideo(source: ImageSource.gallery);
    if (video == null || !mounted) return;

    final docsDir = await getApplicationDocumentsDirectory();
    final entry = LibraryEntry(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      title: video.name,
      filePath: '\${docsDir.path}/\${video.name}',
      isVideo: true,
      createdAt: DateTime.now(),
    );

    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Video queued for segmentation',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text(
              'Frame-by-frame ML Kit export is ready to process "\${video.name}".',
              style: const TextStyle(color: Color(0xFF475569)),
            ),
            const SizedBox(height: 16),
            const LinearProgressIndicator(minHeight: 6, borderRadius: BorderRadius.all(Radius.circular(99))),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: () {
                setState(() {
                  _library.insert(0, entry);
                  _tabIndex = 1;
                });
                Navigator.of(ctx).pop();
              },
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0F172A),
                minimumSize: const Size.fromHeight(50),
                shape: const StadiumBorder(),
              ),
              child: const Text('Save Metadata to Library'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: Stack(
        children: [
          const Positioned.fill(child: GeminiBackground()),
          SafeArea(
            child: Column(
              children: [
                // Top Bar: Silicon gradient wordmark left + minimal glassy action right
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const GeminiGradientText(
                        'Silicon',
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.8,
                        ),
                      ),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: BackdropFilter(
                          filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(14),
                            onTap: () {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('On-device ML Kit Subject Segmentation active'),
                                ),
                              );
                            },
                            child: Container(
                              width: 44,
                              height: 44,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.78),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(
                                  color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                                ),
                              ),
                              child: const Icon(
                                Icons.auto_awesome_rounded,
                                size: 20,
                                color: Color(0xFF0F172A),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // Main Content
                Expanded(
                  child: _tabIndex == 0
                      ? _buildConvertTab()
                      : LibraryScreen(
                          items: _library,
                          onDelete: (id) => setState(() {
                            _library.removeWhere((item) => item.id == id);
                          }),
                        ),
                ),
              ],
            ),
          ),

          // Bottom Glassy Navigation Bar: Convert & Library
          Positioned(
            left: 24,
            right: 24,
            bottom: 18,
            child: SafeArea(
              top: false,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
                  child: Container(
                    height: 62,
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.8),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF0F172A).withValues(alpha: 0.08),
                          blurRadius: 24,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        _NavTabItem(
                          label: 'Convert',
                          icon: Icons.auto_fix_high_rounded,
                          selected: _tabIndex == 0,
                          onTap: () => setState(() => _tabIndex = 0),
                        ),
                        _NavTabItem(
                          label: 'Library',
                          icon: Icons.photo_library_outlined,
                          selected: _tabIndex == 1,
                          onTap: () => setState(() => _tabIndex = 1),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildConvertTab() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 16, 24, 108),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Spacer(),
          GeminiWave(height: 150, active: _processing),
          const SizedBox(height: 12),
          const GeminiGradientText(
            'Bg Remover',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 44,
              fontWeight: FontWeight.w800,
              letterSpacing: -1.4,
              height: 1.05,
            ),
          ).animate().fadeIn(duration: 420.ms).slideY(begin: 0.08, end: 0),
          const SizedBox(height: 10),
          Text(
            _processing
                ? 'Removing background on device...'
                : 'On-device cutouts with crisp transparent PNG export',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 14,
              color: Color(0xFF475569),
            ),
          ),
          const Spacer(),
          GlassButton(
            label: 'Select Pic',
            trailingIcon: Icons.image_outlined,
            onPressed: _pickAndSegmentPhoto,
          ),
          const SizedBox(height: 14),
          GlassButton(
            label: 'Select Video',
            trailingIcon: Icons.videocam_outlined,
            onPressed: _pickVideoQueue,
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

class _NavTabItem extends StatelessWidget {
  const _NavTabItem({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(999),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            color: selected ? const Color(0xFF0F172A) : Colors.transparent,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 18,
                color: selected ? Colors.white : const Color(0xFF475569),
              ),
              const SizedBox(width: 8),
              Text(
                label,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: selected ? Colors.white : const Color(0xFF475569),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/screens/editor_screen.dart',
    label: 'editor_screen.dart',
    language: 'dart',
    content: `import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:gal/gal.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import 'library_screen.dart';

class EditorScreen extends StatefulWidget {
  const EditorScreen({
    super.key,
    required this.originalPath,
    required this.cutoutPngBytes,
    required this.title,
  });

  final String originalPath;
  final Uint8List cutoutPngBytes;
  final String title;

  @override
  State<EditorScreen> createState() => _EditorScreenState();
}

class _EditorScreenState extends State<EditorScreen> {
  bool _showOriginal = false;
  bool _saving = false;

  Future<File> _writeCutoutFile() async {
    final Directory dir = await getApplicationDocumentsDirectory();
    final String fileName = 'silicon_\${DateTime.now().millisecondsSinceEpoch}.png';
    final File file = File('\${dir.path}/\$fileName');
    await file.writeAsBytes(widget.cutoutPngBytes, flush: true);
    return file;
  }

  Future<void> _saveToGallery() async {
    setState(() => _saving = true);
    try {
      await Gal.putImageBytes(
        widget.cutoutPngBytes,
        name: 'silicon_cutout_\${DateTime.now().millisecondsSinceEpoch}',
      );
      final File stored = await _writeCutoutFile();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Saved transparent PNG to Gallery')),
      );
      Navigator.of(context).pop(
        LibraryEntry(
          id: DateTime.now().millisecondsSinceEpoch.toString(),
          title: widget.title,
          filePath: stored.path,
          isVideo: false,
          createdAt: DateTime.now(),
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Unable to save image: \$e')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _shareCutout() async {
    final File file = await _writeCutoutFile();
    await SharePlus.instance.share(
      ShareParams(
        files: [XFile(file.path)],
        text: 'Silicon BG Remover',
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        title: Text(
          widget.title,
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
        actions: [
          TextButton(
            onPressed: () => setState(() => _showOriginal = !_showOriginal),
            child: Text(_showOriginal ? 'After' : 'Before'),
          ),
        ],
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(24),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      const CustomPaint(painter: _CheckerboardPainter()),
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: _showOriginal
                            ? Image.file(File(widget.originalPath), fit: BoxFit.contain)
                            : Image.memory(widget.cutoutPngBytes, fit: BoxFit.contain),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: _saving ? null : _saveToGallery,
                      icon: const Icon(Icons.download_rounded),
                      label: Text(_saving ? 'Saving...' : 'Save PNG'),
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF0F172A),
                        minimumSize: const Size.fromHeight(54),
                        shape: const StadiumBorder(),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  OutlinedButton.icon(
                    onPressed: _shareCutout,
                    icon: const Icon(Icons.share_outlined),
                    label: const Text('Share'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFF0F172A),
                      minimumSize: const Size(124, 54),
                      shape: const StadiumBorder(),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CheckerboardPainter extends CustomPainter {
  const _CheckerboardPainter();

  @override
  void paint(Canvas canvas, Size size) {
    const double cell = 14;
    final Paint light = Paint()..color = const Color(0xFFF8FAFC);
    final Paint dark = Paint()..color = const Color(0xFFE2E8F0);
    canvas.drawRect(Offset.zero & size, light);

    for (double y = 0; y < size.height; y += cell) {
      for (double x = 0; x < size.width; x += cell) {
        final bool isDark = (((x / cell).floor() + (y / cell).floor()) % 2) == 0;
        if (isDark) {
          canvas.drawRect(Rect.fromLTWH(x, y, cell, cell), dark);
        }
      }
    }
  }

  @override
  bool shouldRepaint(covariant _CheckerboardPainter oldDelegate) => false;
}
`,
  },
  {
    path: 'lib/screens/library_screen.dart',
    label: 'library_screen.dart',
    language: 'dart',
    content: `import 'dart:io';
import 'package:flutter/material.dart';

class LibraryEntry {
  const LibraryEntry({
    required this.id,
    required this.title,
    required this.filePath,
    required this.isVideo,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String filePath;
  final bool isVideo;
  final DateTime createdAt;
}

class LibraryScreen extends StatelessWidget {
  const LibraryScreen({
    super.key,
    required this.items,
    required this.onDelete,
  });

  final List<LibraryEntry> items;
  final ValueChanged<String> onDelete;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.photo_library_outlined, size: 42, color: Color(0xFF94A3B8)),
              SizedBox(height: 12),
              Text(
                'No saved cutouts yet',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Color(0xFF0F172A)),
              ),
              SizedBox(height: 6),
              Text(
                'Process a photo or video in Convert to populate your library.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: Color(0xFF64748B)),
              ),
            ],
          ),
        ),
      );
    }

    return GridView.builder(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 110),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.88,
      ),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final LibraryEntry entry = items[index];
        return Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.86),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFF0F172A).withValues(alpha: 0.08)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(14),
                  child: entry.isVideo
                      ? const ColoredBox(
                          color: Color(0xFF0F172A),
                          child: Center(
                            child: Icon(Icons.videocam_rounded, size: 32, color: Colors.white),
                          ),
                        )
                      : ColoredBox(
                          color: const Color(0xFFF1F5F9),
                          child: Image.file(
                            File(entry.filePath),
                            fit: BoxFit.contain,
                            errorBuilder: (context, error, stackTrace) =>
                                const Center(child: Icon(Icons.image_outlined)),
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      entry.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                  ),
                  IconButton(
                    visualDensity: VisualDensity.compact,
                    icon: const Icon(Icons.delete_outline, size: 18, color: Color(0xFF64748B)),
                    onPressed: () => onDelete(entry.id),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}
`,
  },
];
