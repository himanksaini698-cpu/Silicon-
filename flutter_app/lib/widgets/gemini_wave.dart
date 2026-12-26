import 'dart:math' as math;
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
      colors: [
        Color(0x0006B6D4),
        Color(0xFF06B6D4),
        Color(0xFF3B82F6),
        Color(0xFF8B5CF6),
        Color(0x008B5CF6),
      ],
    ),
    _WaveSpec(
      amplitude: 0.27,
      frequency: 2.35,
      speed: -1.0,
      offset: 1.4,
      strokeWidth: 2.3,
      colors: [
        Color(0x0084CC16),
        Color(0xFF84CC16),
        Color(0xFF06B6D4),
        Color(0xFFEC4899),
        Color(0x00EC4899),
      ],
    ),
    _WaveSpec(
      amplitude: 0.21,
      frequency: 2.9,
      speed: 2.0,
      offset: 2.8,
      strokeWidth: 2.0,
      colors: [
        Color(0x00EC4899),
        Color(0xFFEC4899),
        Color(0xFF8B5CF6),
        Color(0xFF3B82F6),
        Color(0x003B82F6),
      ],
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

      canvas.drawPath(
        path,
        Paint()
          ..shader = shader
          ..style = PaintingStyle.stroke
          ..strokeWidth = spec.strokeWidth * 4.5
          ..strokeCap = StrokeCap.round
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8),
      );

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
