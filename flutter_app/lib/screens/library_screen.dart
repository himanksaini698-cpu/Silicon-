import 'dart:io';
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
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF0F172A),
                ),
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
