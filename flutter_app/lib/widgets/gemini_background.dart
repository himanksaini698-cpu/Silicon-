import 'dart:math' as math;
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
                _FloatingOrb(
                  alignment: Alignment(
                    -0.78 + math.sin(t) * 0.22,
                    -0.72 + math.cos(t * 0.8) * 0.16,
                  ),
                  size: 320,
                  color: const Color(0xFFA3E635).withValues(alpha: 0.28),
                  secondaryColor: const Color(0xFF22D3EE).withValues(alpha: 0.24),
                ),
                _FloatingOrb(
                  alignment: Alignment(
                    0.82 + math.cos(t * 0.9) * 0.2,
                    -0.48 + math.sin(t * 1.1) * 0.18,
                  ),
                  size: 300,
                  color: const Color(0xFF3B82F6).withValues(alpha: 0.26),
                  secondaryColor: const Color(0xFF38BDF8).withValues(alpha: 0.2),
                ),
                _FloatingOrb(
                  alignment: Alignment(
                    -0.7 + math.cos(t * 0.7) * 0.24,
                    0.56 + math.sin(t * 0.95) * 0.18,
                  ),
                  size: 310,
                  color: const Color(0xFF8B5CF6).withValues(alpha: 0.22),
                  secondaryColor: const Color(0xFFC084FC).withValues(alpha: 0.18),
                ),
                _FloatingOrb(
                  alignment: Alignment(
                    0.76 + math.sin(t * 0.85) * 0.2,
                    0.68 + math.cos(t * 1.05) * 0.16,
                  ),
                  size: 290,
                  color: const Color(0xFFEC4899).withValues(alpha: 0.24),
                  secondaryColor: const Color(0xFFF472B6).withValues(alpha: 0.16),
                ),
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
