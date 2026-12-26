import 'package:flutter/material.dart';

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
