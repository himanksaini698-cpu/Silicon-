import 'dart:io';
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
    final String fileName = 'silicon_${DateTime.now().millisecondsSinceEpoch}.png';
    final File file = File('${dir.path}/$fileName');
    await file.writeAsBytes(widget.cutoutPngBytes, flush: true);
    return file;
  }

  Future<void> _saveToGallery() async {
    setState(() => _saving = true);
    try {
      await Gal.putImageBytes(
        widget.cutoutPngBytes,
        name: 'silicon_cutout_${DateTime.now().millisecondsSinceEpoch}',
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
          SnackBar(content: Text('Unable to save image: $e')),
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
